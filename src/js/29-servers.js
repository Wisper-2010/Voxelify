/* ─── Серверы с текстовыми и голосовыми каналами ─── */
/* ================= #Серверы с текстовыми и голосовыми каналами ================= */
Object.assign(IC, {
  hash: '<path d="M9 3L7 21M17 3l-2 18M4 8.5h17M3 15.5h17"/>',
  server:
    '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  pin: '<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>',
  reply: '<path d="M9 14L4 9l5-5M4 9h9a7 7 0 0 1 7 7v4"/>'
});
var SV = {
  my: [],
  d: {},
  mem: {},
  st: {},
  un: {},
  uid: '',
  sid: '',
  cid: '',
  msgs: [],
  mu: null,
  re: null,
  ed: null,
  view: 'list',
  v: {},
  pres: {},
  lim: 60,
  mys: null,
  pane: ''
};
const svRef = s => FB.db.collection('sv').doc(s),
  svId = n =>
    [...crypto.getRandomValues(new Uint8Array(n || 12))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32] || 'a').join(''),
  svD = s => SV.d[s || SV.sid],
  svMe = s => (SV.mem[s || SV.sid] || {})[SV.uid];
const svHas = (m, l) => !!(m && (m.r || []).some(r => (l || []).includes(r)));
const svOwn = s => !!svD(s) && svD(s).own === SV.uid,
  svCan = (p, s) => {
    const d = svD(s),
      m = svMe(s);
    if (d && svGA(s, p)) return true;
    return !!(d && m) && (d.own === SV.uid || svHas(m, (d.P || {}).adm) || svHas(m, (d.P || {})[p]));
  };
const svSee = (cid, s) => {
    const d = svD(s),
      l = ((d && d.chp) || {})[cid] || [];
    return svGA(s, 'msg') || !l.length || svCan('adm', s) || svHas(svMe(s), l);
  },
  svWrite = (cid, s) => {
    const d = svD(s),
      l = ((d && d.cho) || {})[cid] || [];
    return svSee(cid, s) && !svNeedOk(s) && svAnOk(cid, s) && (!l.length || svCan('adm', s) || svHas(svMe(s), l));
  };
const svChs = (s, t) =>
  Object.entries((svD(s) || {}).ch || {})
    .filter(([c, x]) => (!t || x.t === t) && svSee(c, s))
    .sort((a, b) => (a[1].o || 0) - (b[1].o || 0) || a[0].localeCompare(b[0]));
const svRoles = s => Object.entries((svD(s) || {}).roles || {}).sort((a, b) => (a[1].o || 0) - (b[1].o || 0)),
  svCol = (uid, s) => {
    const m = (SV.mem[s || SV.sid] || {})[uid],
      x = m && svRoles(s).find(([r]) => (m.r || []).includes(r));
    return x && /^#[0-9a-f]{6}$/i.test(x[1].c || '') ? x[1].c : '';
  };
const svPic = (d, px) =>
  d.ic && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.ic)
    ? `<img src="${d.ic}" width="${px}" height="${px}" alt="">`
    : `<b>${esc(
        String(d.n || '?')
          .trim()
          .split(/\s+/)
          .map(w => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      )}</b>`;
const svSeen = (s, c, v) => {
  let o = libR('voxelify-svs', {});
  if (v) {
    o[s + '/' + c] = v;
    libW('voxelify-svs', o);
  }
  return +o[s + '/' + c] || 0;
};
const svUnread = (s, c) => {
  const x = (SV.st[s] || {})[c],
    r =
      x && x.from !== SV.uid && (+x.at || 0) > svSeen(s, c)
        ? (x.men || []).includes(SV.uid) || x.all || svHas(svMe(s), x.rm || [])
          ? 2
          : 1
        : 0;
  return r === 1 && typeof svMutedCh === 'function' && svMutedCh(s, c) ? 0 : r;
};
const svUnS = s => Math.max(0, ...svChs(s, 't').map(([c]) => svUnread(s, c)));
const svErr = e =>
  toast(tr(e && e.code === 'permission-denied' ? 'Not allowed.' : 'Couldn’t reach Google. Check the internet and try again.'));
/* #окно */
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="svd" hidden role="dialog" aria-label="${esc(tr('Servers'))}"><nav id="svr"></nav><aside id="svc"></aside><main id="svm"><header id="svh"></header><div id="svl" role="log"></div><div id="svre" hidden></div><div id="svsay" hidden><div class="mnbox" id="svmen" hidden></div><button class="g" id="svpic" aria-label="${esc(tr('Send a photo'))}">${ico('image')}</button><button class="g" id="svstk" aria-label="${esc(tr('Stickers'))}" title="${esc(tr('Stickers'))}">${ico('sticker')}</button><textarea id="svt" rows="1" maxlength="2000" class="num txt" aria-label="${esc(tr('Message'))}" placeholder="${esc(tr('Message'))}"></textarea><button type="button" class="g emobt" data-emob="svt" aria-label="${esc(tr('Emoji'))}" title="${esc(tr('Emoji'))}">${ico('smile')}</button><button id="svsend" aria-label="${esc(tr('Send'))}">${ico('send')}</button><input type="file" id="svpf" accept="image/*" hidden></div></main><aside id="svp" hidden></aside></div>`
);
$('chb').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="svb" hidden aria-label="${esc(tr('Servers'))}">${ico('server')}<i class="chbn" hidden></i></button>`
);
vxDlg('svq', 'Servers', '');
vxDlg('svs', 'Server settings', '', true);
/* Маленькое окно с одним полем. Все шаги по порядку */
function svAsk(title, val, ph, fn, max) {
  svAskMain(title, val, ph, fn, max);
  /* заготовки при создании сервера */
  svAskTpl(title);
}
/* основа: маленькое окно с одним полем */
function svAskMain(title, val, ph, fn, max) {
  $('svq').querySelector('h2').textContent = tr(title);
  $('svqb').innerHTML =
    `<input id="svqi" class="num txt" maxlength="${max || 40}" value="${esc(val || '')}" placeholder="${esc(tr(ph || ''))}" autocomplete="off"><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="svqk">${esc(tr('Done'))}</button></div>`;
  showAnim($('svq'));
  const go = () => {
    const v = $('svqi').value.trim();
    if (!v) return;
    vxHide('svq');
    fn(v);
  };
  $('svqk').onclick = go;
  $('svqi').onkeydown = e => {
    if (e.key === 'Enter') go();
  };
  setTimeout(() => {
    $('svqi').focus();
    $('svqi').select();
  }, 40);
}
/* #слушаем облако */
function svStart() {
  const u = myUid();
  if (u === SV.uid) return;
  svStop();
  SV.uid = u;
  if (!u || !FB) return;
  SV.mys = FB.db
    .collection('mysv')
    .doc(u)
    .onSnapshot(
      s => {
        const l = s.exists && Array.isArray(s.data().l) ? s.data().l.slice(0, 50) : [];
        for (const x of SV.my) if (!l.includes(x)) svOff(x);
        SV.my = l;
        l.forEach(svOn);
        svDraw();
      },
      () => {}
    );
}
/* перестать следить */
function svStop() {
  if (SV.mys) SV.mys();
  svvLeave(true);
  Object.keys(SV.un).forEach(svOff);
  svClose();
  Object.assign(SV, { my: [], uid: '', mys: null, d: {}, mem: {}, st: {}, v: {} });
  svDraw();
}
/* Перестать следить за сервером. Все шаги по порядку */
function svOff(s) {
  /* забыть тайм-ауты */
  delete SV.tmo[s];
  svOffMain(s);
}
/* основа: перестать следить за сервером */
function svOffMain(s) {
  (SV.un[s] || []).forEach(f => {
    try {
      f();
    } catch (e) {}
  });
  delete SV.un[s];
  delete SV.d[s];
  delete SV.mem[s];
  delete SV.st[s];
  delete SV.v[s];
  if (SVV.sid === s) svvLeave(true);
  if (SV.sid === s) {
    svClose();
    SV.sid = '';
    SV.cid = '';
  }
}
/* Начать следить за сервером. Все шаги по порядку */
function svOn(s) {
  /* следили ли уже */
  const was = !!SV.un[s];
  svOnMain(s);
  /* события сервера */
  svOnEvents(s, was);
  /* тайм-ауты */
  svOnTimeouts(s, was);
}
/* основа: начать следить за сервером */
function svOnMain(s) {
  if (SV.un[s]) return;
  const R = svRef(s),
    U = (SV.un[s] = []),
    gone = e => {
      if (e && e.code === 'permission-denied' && SV.un[s]) {
        svForget(s);
      }
    };
  U.push(
    R.onSnapshot(d => {
      if (!d.exists) {
        svForget(s);
        return;
      }
      SV.d[s] = d.data();
      if (!SV.sid && !$('svd').hidden) svPick(s);
      svDraw();
      if (SV.sid === s && SV.cid && !(svD(s).ch || {})[SV.cid]) svFirst();
    }, gone)
  );
  U.push(
    R.collection('mem').onSnapshot(q => {
      const m = {};
      q.docs.forEach(d => (m[d.id] = d.data()));
      const had = (SV.mem[s] || {})[SV.uid];
      SV.mem[s] = m;
      if (!m[SV.uid] && !(SV.adm && SV.adm.has(s))) {
        if (had && SV.bye !== s && typeof vxSfx === 'function')
          svRef(s)
            .collection('ban')
            .doc(SV.uid)
            .get()
            .then(d => vxSfx(d.exists ? 'ban' : 'kick'))
            .catch(() => vxSfx('kick'));
        svForget(s);
        return;
      }
      if (SV.sid === s) {
        svNames().then(() => svDraw());
      } else svDraw();
    }, gone)
  );
  U.push(
    R.collection('st').onSnapshot(q => {
      const first = !SV.st[s],
        old = SV.st[s] || {},
        m = {};
      q.docs.forEach(d => (m[d.id] = d.data()));
      SV.st[s] = m;
      if (first) for (const c in m) if (!svSeen(s, c)) svSeen(s, c, +m[c].at || 1);
      if (!first)
        for (const c in m) {
          const x = m[c];
          if (
            (!old[c] || old[c].at !== x.at) &&
            svUnread(s, c) &&
            svSee(c, s) &&
            !(SV.sid === s && SV.cid === c && !$('svd').hidden && !document.hidden)
          )
            svPing(s, c, x);
        }
      if (SV.sid === s && SV.cid) svRead();
      svDraw();
    }, gone)
  );
  U.push(
    R.collection('v').onSnapshot(q => {
      const m = {};
      q.docs.forEach(d => (m[d.id] = d.data()));
      SV.v[s] = m;
      svvSync(s);
      svDraw();
    }, gone)
  );
}
async function svForget(s) {
  svOff(s);
  if (SV.my.includes(s)) {
    SV.my = SV.my.filter(x => x !== s);
    try {
      await FB.db.collection('mysv').doc(SV.uid).set({ l: SV.my });
    } catch (e) {}
  }
  svDraw();
}
/* Новое сообщение в другом канале. Все шаги по порядку */
async function svPing(s, c, x) {
  await svPingMain(s, c, x);
  /* уведомление, если вас упомянули */
  await svPingNote(s, c, x);
}
/* само новое сообщение словами: отметка канала его не хранит, поэтому читаем одну запись (и помним её) */
const PNGT = { k: '', p: null };
function svPingTxt(s, c, x) {
  const k = s + '/' + c + '/' + x.at;
  if (PNGT.k !== k) {
    PNGT.k = k;
    PNGT.p = svRef(s)
      .collection('c')
      .doc(c)
      .collection('m')
      .where('at', '==', x.at)
      .limit(1)
      .get()
      .then(q => {
        const m = q.docs[0] && q.docs[0].data();
        return m ? msgPrev(m).replace(/\s+/g, ' ').trim() : '';
      })
      .catch(() => '');
  }
  return PNGT.p;
}
/* основа: новое сообщение в другом канале */
async function svPingMain(s, c, x) {
  if (ntQuiet() || svNtf(s, c) === 'x') return;
  const men = svUnread(s, c) === 2;
  if (!men) return;
  const u = (await userGet(x.from)) || {},
    d = svD(s);
  if (!d) return;
  const t = await svPingTxt(s, c, x);
  toast((u.name || '?') + ' → ' + d.n + ' #' + ((d.ch || {})[c] || {}).n + (t ? ': ' + t : ''));
  try {
    sfx('pop');
  } catch (e) {}
}
const svNames = () =>
    Promise.all(
      Object.keys(SV.mem[SV.sid] || {})
        .slice(0, 200)
        .map(async u => {
          SV.us = SV.us || {};
          if (!SV.us[u]) SV.us[u] = (await userGet(u)) || { handle: '?', name: tr('Deleted profile') };
        })
    ),
  svU = u => (SV.us || {})[u] || { name: '…', handle: '' },
  svAv = (u, px) => {
    const d = svU(u);
    return avHtml({ name: d.name || d.handle, col: d.col, av: d.av }, px);
  };
/* #рисование */
/* Открыть окно серверов. Все шаги по порядку */
function svOpen(sid, cid) {
  /* личные чаты уступают место */
  dmOff();
  svOpenMain(sid, cid);
}
/* основа: открыть окно серверов */
function svOpenMain(sid, cid) {
  if (!myUid()) {
    toast(tr('Sign in to use servers'));
    return;
  }
  if (FB) svStart();
  showAnim($('svd'));
  if (sid) svPick(sid, cid);
  else if (SV.sid) svDraw();
  else if (SV.my[0] && svD(SV.my[0])) svPick(SV.my[0]);
  else svDraw();
  svPres(true);
}
/* Скрыть окно серверов. Все шаги по порядку */
function svHide() {
  /* личные чаты закрываются вместе с ним */
  dmOff();
  svHideMain();
}
/* основа: скрыть окно серверов */
function svHideMain() {
  hideAnim($('svd'));
  svClose();
}
/* Закрыть сервер. Все шаги по порядку */
function svClose() {
  /* убрать «печатает…» */
  svCloseTyping();
  svCloseMain();
}
/* основа: закрыть сервер */
function svCloseMain() {
  if (SV.mu) {
    SV.mu();
    SV.mu = null;
  }
}
/* выбрать сервер */
async function svPick(s, c) {
  if (SV.sid !== s) {
    svClose();
    SV.sid = s;
    SV.cid = '';
    SV.pane = grPane(s);
  }
  SV.view = 'ch';
  await svNames();
  if (c) svChan(c);
  else if (innerWidth > 700 || SV.cid) svFirst();
  svDraw();
  svPres(true);
}
function svFirst() {
  const c = SV.cid && (svD().ch || {})[SV.cid] && svSee(SV.cid) ? SV.cid : (svChs(SV.sid, 't')[0] || [])[0];
  if (c) svChan(c, innerWidth <= 700);
  else {
    svClose();
    SV.cid = '';
    SV.msgs = [];
    svDraw();
  }
}
/* Выбрать канал. Все шаги по порядку */
function svChan(c, quiet) {
  /* откуда начинаются новые сообщения */
  svChanMark(c);
  svChanMain(c, quiet);
  /* вернуть черновик */
  svChanDraft();
}
/* основа: выбрать канал */
function svChanMain(c, quiet) {
  svClose();
  SV.cid = c;
  SV.msgs = [];
  SV.re = SV.ed = null;
  SV.lim = 60;
  if (!quiet) SV.view = 'msg';
  $('svl').innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  svListen();
  svDraw();
  svRead();
}
/* Следить за открытым каналом. Все шаги по порядку */
function svListen() {
  svListenMain();
  /* «печатает…» и медленный режим */
  svListenTyping();
}
/* основа: слушать новые сообщения канала */
function svListenMain() {
  svClose();
  const s = SV.sid,
    c = SV.cid;
  SV.mu = svRef(s)
    .collection('c')
    .doc(c)
    .collection('m')
    .orderBy('at', 'desc')
    .limit(SV.lim)
    .onSnapshot(
      { includeMetadataChanges: false },
      q => {
        if (SV.sid !== s || SV.cid !== c) return;
        SV.msgs = q.docs.map(d => ({ id: d.id, ...d.data() })).reverse();
        svMsgs();
        svRead();
      },
      e => {
        if (SV.cid === c)
          $('svl').innerHTML =
            `<p class="hint">${esc(tr(e.code === 'permission-denied' ? 'Not allowed.' : 'Couldn’t reach Google. Check the internet and try again.'))}</p>`;
      }
    );
}
/* отметить канал прочитанным */
function svRead() {
  if (document.hidden || $('svd').hidden || !SV.cid || (innerWidth <= 700 && SV.view !== 'msg')) return;
  const x = (SV.st[SV.sid] || {})[SV.cid];
  if (x && svSeen(SV.sid, SV.cid) < (+x.at || 0)) {
    svSeen(SV.sid, SV.cid, +x.at);
    svDraw();
  }
}
var svDT = 0;
/* окно сервера: каналы слева, сообщения посередине, люди справа */
function svDraw() {
  clearTimeout(svDT);
  svDT = setTimeout(svDraw0, 15);
}
/* Окно сервера целиком. Вызывайте svDraw(): она собирает частые просьбы в одну. Все шаги по порядку */
function svDraw0() {
  /* каналы без уведомлений сразу прочитаны */
  svDrawSeen();
  /* имена, которые люди выбрали для этого сервера */
  svNickApply();
  svDrawMain();
  /* кнопка поиска */
  svDrawSearchBtn();
  /* правила сервера: пока человек не согласен, писать нельзя */
  svRulesGate();
  if (SV.sid && svNeedOk(SV.sid)) $('svsay').hidden = true;
  /* медленный режим только что включили, выключили или изменили */
  if (SV.slNow !== svSlow()) svSlowUI();
  /* группа выглядит проще сервера */
  svDrawGroup();
  /* описание сервера и кнопка каталога */
  svDrawAbout();
  /* кнопки звонка в группе */
  try {
    gcHead();
  } catch (e) {}
  /* кнопка личных чатов слева */
  svDrawChatsBtn();
  /* баннер, цвет и название сервера */
  svDrawLook();
  /* заглушённые каналы и черновики */
  svDrawMuted();
  /* поднятые руки */
  svDrawHands();
  /* каналы-форумы */
  svDrawForums();
  /* приветствие новичка */
  svDrawWelcome();
  /* тайм-аут вместо поля ввода */
  svDrawTimeout();
  /* предел людей в голосовом канале, отложенные сообщения */
  svDrawLimits();
  /* ветки под каналами */
  svDrawThreads();
  /* счётчики непрочитанного */
  svDrawUnread();
  /* папки серверов */
  try {
    sfoApply();
  } catch (e) {}
  /* что происходит в голосовом канале */
  svDrawVoiceStatus();
  /* звонок над чатом группы, значки разговора слева, своя панель под чатами */
  gcPan();
  svDrawLive();
  chMeDraw();
}
/* основа: окно сервера целиком. Вызывайте svDraw(): она собирает частые просьбы в одну */
function svDrawMain() {
  const b = $('svb');
  b.hidden = !myUid() || !fbOn();
  const un = SV.my.map(s => (svD(s) ? svUnS(s) : 0)),
    top = Math.max(0, ...un),
    bi = b.querySelector('.chbn');
  bi.hidden = !top;
  bi.textContent = top > 1 ? '@' : '';
  if ($('svd').hidden) return;
  const d = svD(),
    V = $('svd');
  V.dataset.view = d ? SV.view : 'list';
  $('svr').innerHTML =
    `<button class="svi" data-svx="1" aria-label="${esc(tr('Close'))}">${ico('back')}</button>` +
    [...SV.my, ...(SV.adm || [])]
      .filter(s => svD(s))
      .map(s => {
        const n = svUnS(s);
        return `<button class="svi${s === SV.sid ? ' on' : ''}" data-svs="${s}" title="${esc(svD(s).n)}" aria-label="${esc(svD(s).n)}">${svPic(svD(s), 46)}${n ? `<i class="${n > 1 ? 'm' : ''}">${uncSv(s)}</i>` : ''}</button>`;
      })
      .join('') +
    `<button class="svi add" data-sva="new" aria-label="${esc(tr('Add a server'))}" title="${esc(tr('Add a server'))}">${ico('plus')}</button>`;
  if (!d) {
    $('svc').innerHTML =
      `<div class="svemp">${ico('server')}<h3>${esc(tr('Servers'))}</h3><p>${esc(tr('A place for your company: text channels, voice with camera and screen, roles.'))}</p><button class="tgbig" data-sva="make">${esc(tr('Create a server'))}</button><button class="tg" data-sva="join">${esc(tr('Join by invite'))}</button></div>`;
    $('svh').innerHTML = '';
    $('svl').innerHTML = '';
    $('svsay').hidden = true;
    $('svp').hidden = true;
    return;
  }
  const row = ([c, x]) => {
      const n = svUnread(SV.sid, c),
        lock = (d.chp || {})[c] && d.chp[c].length;
      return `<button class="svch${c === SV.cid ? ' on' : ''}${n ? ' un' : ''}" data-svch="${c}">${ico(lock ? 'lock' : 'hash')}<span>${esc(x.n)}</span>${n > 1 ? '<i>@</i>' : ''}${svCan('ch') ? `<em data-svce="${c}" role="button" tabindex="0" aria-label="${esc(tr('Edit'))}">${ico('gear')}</em>` : ''}</button>`;
    },
    vrow = ([c, x]) => {
      const L = svvIn(SV.sid, c);
      return (
        `<button class="svch v${SVV.ch === c && SVV.sid === SV.sid ? ' on' : ''}" data-svv="${c}">${ico('vol')}<span>${esc(x.n)}</span>${L.length ? `<i class="cn">${L.length}</i>` : ''}${svCan('ch') ? `<em data-svce="${c}" role="button" tabindex="0" aria-label="${esc(tr('Edit'))}">${ico('gear')}</em>` : ''}</button>` +
        L.map(u => {
          const p = SVV.ch === c ? SVV.pcs.get(u) : null,
            st = u === SV.uid && SVV.ch === c ? { m: ME.mute, d: ME.deaf, c: !!ME.cam, s: !!ME.scr } : p ? p.st : {};
          return `<div class="svvu" data-svu="${u}"><span data-spk="${u === SV.uid ? 'me' : 's:' + u}">${svAv(u, 24)}</span><b>${esc(svU(u).name || '')}</b>${st.s ? ico('screen') : ''}${st.c ? ico('cam') : ''}${st.m ? ico('micoff') : ''}${st.d ? ico('headoff') : ''}</div>`;
        }).join('')
      );
    };
  const add = t =>
    svCan('ch') ? `<button class="g" data-sva="${t}" aria-label="${esc(tr('Add a channel'))}">${ico('plus')}</button>` : '';
  const T0 = $('svc').scrollTop;
  $('svc').innerHTML =
    `<div class="svn"><button data-sva="menu">${esc(d.n)} <small>⌄</small></button></div><div class="svcl">${svCats(row, vrow, add)}</div><div id="svvb"></div><div class="svme">${meBar()}</div>`;
  $('svc').scrollTop = T0;
  svvBar();
  const c = (d.ch || {})[SV.cid];
  $('svh').innerHTML = c
    ? `<button class="g svback" data-sva="back" aria-label="${esc(tr('Back'))}">${ico('back')}</button>${ico('hash')}<b>${esc(c.n)}</b><small>${esc(c.tp || '')}</small><span class="clgap"></span><button class="g" data-sva="pins" aria-label="${esc(tr('Pinned'))}">${ico('pin')}</button><button class="g" data-sva="mem" aria-label="${esc(tr('Members'))}">${ico('users')}</button>`
    : `<button class="g svback" data-sva="back" aria-label="${esc(tr('Back'))}">${ico('back')}</button>`;
  $('svsay').hidden = !c || !svWrite(SV.cid);
  if (!c && SV.view !== 'vc') $('svl').innerHTML = `<p class="hint chemp" data-vxm="house">${esc(tr('No channels here yet.'))}</p>`;
  svPane();
}
const svLink0 = t =>
  esc(t)
    .replace(/&lt;(https?:\/\/[^\s<]+?)&gt;/g, '$1')
    .replace(/https?:\/\/[^\s<\u0001\u0002]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    /* @ник, @all и @роль: роль может быть на любом языке */
    .replace(/(^|[\s(\u0001])@([^\s@<>&,!?;:()*~|\u0000-\u0002]{2,30})/g, (m, a, w) => {
      const h = w.replace(/\.+$/, ''),
        r = /^([a-z0-9_.]{3,20})$/.test(h) ? null : svRoleBy(SV.sid, h);
      if (!r && !/^([a-z0-9_.]{3,20})$/.test(h)) return m;
      const me = h === 'all' || h === (prof.handle || '') || (r && svHas(svMe(), [r[0]]));
      return `${a}<span class="svat${me ? ' me' : ''}">@${h}</span>${w.slice(h.length)}`;
    })
    .replace(/&lt;t:\d{9,11}&gt;/g, tmHtml)
    .replace(/\n/g, '<br>');
/* разметка сообщений в серверах, привычная по другим чатам: курсив, подчёркивание, зачёркивание, код, блок кода, спойлер (открывается нажатием) и цитата. Сначала вынимаем код, чтобы внутри ничего не размечать; ссылки и теги не трогаем */
const svLink = t => {
  const C = [];
  let s = String(t || '')
    .replace(/[\u0000-\u0002]/g, '')
    .replace(/```\n?([\s\S]*?)```|`([^`\n]+)`/g, (m, b, i) => {
      C.push(b != null ? { b: b.replace(/\n$/, '') } : { i });
      return '\u0000' + (C.length - 1) + '\u0000';
    });
  /* края спойлера помечаем, а тегами делаем в самом конце: внутри него может быть всё остальное */
  s = splMark(s);
  s = svLink0(s);
  s = s
    .split(/(<a [^>]*>[\s\S]*?<\/a>|<[^>]+>)/)
    .map((p, k) =>
      k % 2
        ? p
        : p
            .replace(/~~([^~\n]+?)~~/g, '<s>$1</s>')
            .replace(/(^|[^\w_])__([^_\n]+?)__(?![\w_])/g, '$1<u>$2</u>')
            .replace(/(^|[^\w*])\*([^*\n]+?)\*(?![\w*])/g, '$1<i>$2</i>')
    )
    .join('');
  {
    const L = s.split(/<br\s*\/?>|\n/);
    s = L.map((ln, i) => {
      const q = /^&gt; ?/.test(ln);
      return (q ? `<span class="svq">${ln.replace(/^&gt; ?/, '')}</span>` : ln) + (i < L.length - 1 && !q ? '<br>' : '');
    }).join('');
  }
  return splTags(s)
    .replace(/\u0000(\d+)\u0000/g, (m, n) => {
      const c = C[+n];
      return c ? (c.b != null ? `<pre class="svpre">${esc(c.b)}</pre>` : `<code class="svcode">${esc(c.i)}</code>`) : '';
    })
    .replace(/(<\/pre>)<br>/g, '$1');
};
document.addEventListener('click', e => {
  const p = e.target.closest && e.target.closest('.svspl');
  if (!p || p.classList.contains('on')) return;
  /* первое нажатие только открывает: ссылка внутри сработает со второго */
  e.preventDefault();
  splOpen(p);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('svspl')) {
    e.preventDefault();
    splOpen(e.target);
  }
});
const SVRX = ['👍', '❤️', '😂', '🔥', '😮', '😢', '🎉', '👀', '🎵', '🎧', '💿', '⭐', '⚡', '👑', '🐾'];
/* Сообщения канала. Все шаги по порядку */
function svMsgs() {
  /* имена, которые люди выбрали для этого сервера */
  svNickApply();
  /* имена вебхуков */
  svMsgsHookNames();
  /* при медленном режиме отсчёт идёт от своего последнего сообщения */
  if (svSlow()) svSlowUI();
  /* первое сообщение открытой ветки могли изменить */
  svThHead();
  /* в канале-форуме вместо сообщений темы */
  if (SV.cid && svIsFo(SV.cid)) {
    foDraw($('svl'));
    svMsgsJump();
    return;
  }
  /* запомнить место в ленте, чтобы она не прыгнула */
  const { L, a, end } = svMsgsPlace();
  svMsgsMain();
  /* файлы и карточки, переход к найденному сообщению */
  svMsgsExtra();
  /* вернуться на это место */
  svMsgsPlaceBack(L, a, end);
  /* линия «Новые сообщения» */
  svMsgsNewLine();
  /* «присоединился к серверу» */
  svMsgsJoined();
  /* метка «Вебхук» */
  svMsgsHooks();
  /* кто поставил реакцию */
  svMsgsWho();
  /* наклейки сервера */
  svMsgsStickers();
  /* GIF */
  svMsgsGifs();
  /* спойлеры внутри цитат */
  svMsgsSpoilers();
  /* карточки ссылок */
  svMsgsLinks();
  /* кнопка «Ответить в ветке» */
  svMsgsThreadBtn();
  /* мои сообщения справа, время внутри облачка */
  svMsgsMine();
  /* новое сообщение плавно въезжает */
  smIn($('svl'), SV.sid + '/' + SV.cid, SV.msgs, x => x.dataset && x.dataset.m);
}
/* основа: сообщения канала */
function svMsgsMain() {
  const L = $('svl');
  if (!SV.cid) return;
  const near = L.scrollHeight - L.scrollTop - L.clientHeight < 140 || !L._c || L._c !== SV.cid,
    h0 = L.scrollHeight,
    t0 = L.scrollTop;
  L._c = SV.cid;
  let pu = '',
    pa = 0,
    day = '';
  L.innerHTML =
    (SV.msgs.length >= SV.lim ? `<button class="tg svmore" data-sva="more">${esc(tr('Earlier messages'))}</button>` : '') +
    (SV.msgs
      .map(m => {
        const u = svU(m.from),
          dd = new Date(+m.at || 0).toDateString(),
          sep =
            dd !== day
              ? `<div class="chday">${esc(new Date(+m.at || 0).toLocaleDateString(cfg.lang, { day: 'numeric', month: 'long' }))}</div>`
              : '';
        const same = !sep && !m.re && m.from === pu && m.at - pa < 300000;
        day = dd;
        pu = m.from;
        pa = m.at;
        const rx = {};
        for (const [q, e] of Object.entries(m.rx || {}))
          for (const x of SVRX) if (typeof e === 'string' && e.split(',').includes(x)) (rx[x] = rx[x] || []).push(q);
        const body =
          (m.stk === 'own' || m.stk === 'gif') && svSkOk(m.img)
            ? `<span class="chstk svskm${m.stk === 'gif' ? ' gif' : ''}"><img src="${m.img}" alt="${m.stk === 'gif' ? 'GIF' : esc(tr('Sticker'))}" loading="lazy"></span>`
            : m.img && /^data:image\/(jpeg|png|webp);base64,/.test(m.img)
            ? `<span class="chimg"><img src="${m.img}" alt="${esc(tr('Photo'))}" loading="lazy"></span>`
            : m.stk && STKR[m.stk]
              ? `<span class="chstk">${STKR[m.stk]}</span>`
              : `<span class="svtx">${svLink(m.text || '')}${m.ed ? edTag(m.ed) : ''}</span>`;
        return `${sep}<div class="svmg${same ? ' same' : ''}${(m.men || []).includes(SV.uid) || m.all || svHas(svMe(), m.rm || []) ? ' men' : ''}" data-m="${esc(m.id)}">${same ? '<i class="svsp"></i>' : `<span data-svu="${esc(m.from)}">${svAv(m.from, 38)}</span>`}<div>${m.re ? `<button class="svq" data-svgo="${esc(m.re.id || '')}">${ico('reply')} <b>${esc(svU(m.re.from).name || '')}</b> ${esc(String(m.re.text || '').slice(0, 80))}</button>` : ''}${same ? '' : `<div class="svnm"><b data-svu="${esc(m.from)}" style="${svCol(m.from) ? 'color:' + svCol(m.from) : ''}">${esc(u.name || u.handle || '')}</b><small>${hhmm(m.at)}</small>${m.pin ? ico('pin') : ''}</div>`}${body}${
          Object.keys(rx).length
            ? `<div class="svrx">${Object.entries(rx)
                .map(
                  ([e, w]) =>
                    `<button class="${w.includes(SV.uid) ? 'on' : ''}" data-rx="${e}">${rxH(e)}<b>${w.length}</b></button>`
                )
                .join('')}</div>`
            : ''
        }</div><div class="svac">${rxqHtml('data-svm')}<button class="g" data-svm="rx" aria-label="${esc(tr('Reaction'))}">${ico('smile')}</button><button class="g" data-svm="re" aria-label="${esc(tr('Reply'))}">${ico('reply')}</button>${m.from === SV.uid && m.text ? `<button class="g svhx" data-svm="ed" aria-label="${esc(tr('Edit'))}" title="${esc(tr('Edit'))}">${ico('edit')}</button>` : ''}${m.file || /^hk:/.test(m.from || '') ? '' : `<button class="g svhx" data-svm="fw" aria-label="${esc(tr('Forward'))}" title="${esc(tr('Forward'))}">${ico('share')}</button>`}<button class="g" data-svm="more" aria-label="${esc(tr('More'))}">⋯</button></div></div>`;
      })
      .join('') || `<p class="hint chemp" data-vxm="mail">${esc(tr('No messages yet. Say hi!'))}</p>`);
  L.scrollTop = near ? L.scrollHeight : t0 + (SV.grow ? L.scrollHeight - h0 : 0);
  SV.grow = false;
}
/* #отправка */
/* Отправить сообщение в канал. Сначала проверки, потом запись, потом уборка. Возвращает true, если ушло */
async function svSend(o) {
  /* тихая отправка */
  if (SIL) o = { ...o, sil: true };
  /* автомодерация */
  const why = svAmod(o);
  if (why) {
    toast(why);
    return false;
  }
  /* медленный режим */
  const wait = svSlowLeft();
  if (wait > 0) {
    toast(trf('Slow mode: wait {t}', { t: svSlT(wait) }));
    return false;
  }
  const s = SV.sid,
    c = SV.cid,
    d = svD(),
    draft = svDrK();
  if (!d || !c || !svWrite(c)) return false;
  const m = svSendMen(o);
  SV.re = null;
  svReUI();
  if (!(await svSendMain(s, c, m))) return false;
  /* медленный режим считает с этой минуты, «печатает…» гаснет */
  SV.sl[s + '/' + c] = Date.now();
  svTyOff();
  svSlowUI();
  /* в маленькой группе о сообщении узнают все, а не только упомянутые */
  if (d.g) for (const u of Object.keys(SV.mem[s] || {})) if (u !== SV.uid) pushTo(u, s, 'msg', { c });
  /* линия «Новые сообщения» и черновик больше не нужны */
  svSendClean(draft, o.text != null);
  /* статистика сервера */
  sstAdd(s, c, 'n', 1);
  return true;
}
/* кого зовёт сообщение: @ник, @all, @роль и тот, кому отвечают */
function svSendMen(o) {
  const s = SV.sid,
    mem = SV.mem[s] || {},
    txt = String(o.text || ''),
    hs = [...txt.matchAll(/(?:^|[\s(])@([a-z0-9_.]{3,20})/g)].map(x => x[1]),
    men = Object.keys(mem)
      .filter(u => u !== SV.uid && hs.includes(svU(u).handle))
      .slice(0, 20),
    rm = svRoleMen(txt),
    m = { ...o };
  if (rm.length) m.rm = rm;
  if (/(^|\s)@all(?![a-z0-9_])/.test(txt) && svCan('msg')) m.all = true;
  const r = SV.re;
  if (r) {
    m.re = { id: r.id, from: r.from, text: splCut(r.text || msgPrev(r), 80) };
    if (r.from !== SV.uid && !men.includes(r.from) && mem[r.from]) men.push(r.from);
  }
  if (men.length) m.men = men;
  return m;
}
/* сама запись в облако: сообщение и отметка «в канале новое» */
async function svSendMain(s, c, m) {
  try {
    /* видео ждёт свой первый кадр, остальное уходит сразу */
    if (cxNeedTh(m)) m = await cxWithTh(m);
    const at = Date.now(),
      B = FB.db.batch(),
      R = svRef(s);
    B.set(
      R.collection('c')
        .doc(c)
        .collection('m')
        .doc(at.toString(36) + svId(4)),
      { from: SV.uid, at, ...m }
    );
    B.set(R.collection('st').doc(c), { at, from: SV.uid, men: m.men || [], all: !!m.all, rm: m.rm || [] });
    svSeen(s, c, at);
    await B.commit();
    for (const u of (m.men || []).slice(0, 5)) pushTo(u, s, 'msg', { c, men: 1 });
    return true;
  } catch (e) {
    svErr(e);
    return false;
  }
}
/* Сохранить правку своего сообщения вместе с прошлой версией. Старые правила базы истории не знают, тогда пишем без неё */
async function svEditSave(m, v) {
  if (v === m.text) return true;
  const r = svMsgRef(m.id),
    o = { text: v, ed: Date.now() };
  try {
    await r
      .update({ ...o, ...ehAdd(m, 2000) })
      .catch(e => (e && e.code === 'permission-denied' ? r.update(o) : Promise.reject(e)));
    return true;
  } catch (e) {
    svErr(e);
    return false;
  }
}
/* отправить то, что в поле ввода */
async function svSay() {
  const i = $('svt'),
    v = tmOut(i.value.trim()).slice(0, 2000);
  if (!v) return;
  i.value = '';
  svGrow();
  $('svmen').hidden = true;
  if (SV.ed) {
    const om = SV.ed;
    SV.ed = null;
    svReUI();
    await svEditSave(om, v);
    return;
  }
  if (!(await svSend({ text: v }))) i.value = tmIn(v);
}
const svMsgRef = id => svRef(SV.sid).collection('c').doc(SV.cid).collection('m').doc(id),
  svGrow = () => {
    const t = $('svt');
    if (!t) return;
    if (!t.offsetParent || !t.scrollHeight) {
      t.style.height = '';
      return;
    }
    t.style.height = 'auto';
    t.style.height = Math.min(140, Math.max(38, t.scrollHeight)) + 'px';
  };
function svReUI() {
  const b = $('svre'),
    m = SV.re || SV.ed;
  b.hidden = !m;
  if (m)
    b.innerHTML = `<span>${ico(SV.ed ? 'edit' : 'reply')} ${esc(SV.ed ? tr('Editing') : svU(m.from).name || '')}: ${esc(splCut(m.text, 60))}</span><button class="g" data-sva="rex" aria-label="${esc(tr('Cancel'))}">${ico('x')}</button>`;
}
$('svsend').onclick = svSay;
$('svt').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) {
    e.preventDefault();
    svSay();
  } else if (e.key === 'Escape' && (SV.re || SV.ed)) {
    e.stopPropagation();
    SV.re = SV.ed = null;
    svReUI();
  } else if (e.key === 'ArrowUp' && !$('svt').value) {
    const m = [...SV.msgs].reverse().find(x => x.from === SV.uid && x.text);
    if (m) {
      e.preventDefault();
      svEdit(m);
    }
  }
});
/* изменить своё сообщение */
function svEdit(m) {
  /* запись форума правится в том же окне, где её писали */
  if (svIsFo(SV.cid)) {
    foNew(m);
    return;
  }
  SV.ed = m;
  SV.re = null;
  $('svt').value = tmIn(m.text || '');
  svReUI();
  svGrow();
  $('svt').focus();
}
$('svt').addEventListener('input', svGrow);
$('svstk').onclick = () => stkPick($('svstk'), 'sv');
$('svpic').onclick = () => $('svpf').click();
/* отправить картинку */
const svImg = async f => {
  const img = await imgShrink(f, 1280, 560000);
  img ? svSend({ img }) : toast(tr('This picture can’t be sent'));
};
$('svpf').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) svImg(f);
};
$('svt').addEventListener('paste', e => {
  const f = [...((e.clipboardData && e.clipboardData.files) || [])].find(f => /^image\//.test(f.type));
  if (f) {
    e.preventDefault();
    svImg(f);
  }
});
/* пункты меню сообщения: кнопка ⋯ и правая кнопка. Красные всегда в конце */
function svMsgItems(m) {
  const id = m.id,
    mine = m.from === SV.uid,
    mod = svCan('msg'),
    red = [
      ...(mine || mod
        ? [
            {
              ic: 'trash',
              l: tr('Delete'),
              danger: 1,
              f: () =>
                delAsk(() =>
                  svMsgDel(id)
                    .then(() => {
                      if (!mine) svLog('del', m.from, m.text || '');
                    })
                    .catch(svErr)
                )
            }
          ]
        : []),
      ...(mod && !svIsFo(SV.cid) ? [{ ic: 'trash', l: tr('Clear from here'), danger: 1, f: () => svPurge(id) }] : [])
    ];
  return [
    ...(m.text
      ? [
          {
            ic: 'copy',
            l: tr('Copy'),
            f: () =>
              navigator.clipboard &&
              navigator.clipboard
                .writeText(m.text)
                .then(() => toast(tr('Copied')))
                .catch(() => {})
          }
        ]
      : []),
    ...(mine && m.text ? [{ ic: 'edit', l: tr('Edit'), f: () => svEdit(m) }] : []),
    ...(mod
      ? [
          {
            ic: 'pin',
            l: tr(m.pin ? 'Unpin' : 'Pin'),
            f: () =>
              svMsgRef(id)
                .update({ pin: !m.pin })
                .then(() => svLog('pin', '', m.text || ''))
                .catch(svErr)
          }
        ]
      : []),
    ...(mine ? [] : [{ ic: 'warn', l: tr('Report'), f: () => svReport(m) }]),
    { ic: 'chat', l: svThLbl(m), f: () => svThOpen(id) },
    {
      ic: 'bmark',
      l: tr(svBmAt(SV.sid, SV.cid, id) >= 0 ? 'Remove from saved' : 'Save message'),
      f: () => svBmTog(m)
    },
    /* файлы и сообщения вебхуков не пересылаются */
    ...(m.file || /^hk:/.test(m.from || '') ? [] : [{ ic: 'share', l: tr('Forward'), f: () => svFwd(m) }]),
    { ic: 'alarm', l: tr('Remind me'), f: svRmdFn(m) },
    ...(red.length ? [{ sep: 1 }, ...red] : [])
  ];
}
/* ответить на сообщение */
function svReply(m) {
  SV.re = m;
  SV.ed = null;
  svReUI();
  $('svt').focus();
}
$('svl').addEventListener('click', e => {
  const b = e.target.closest('[data-svm],[data-rx],[data-svgo],[data-svu],[data-sva],.chimg img,a');
  if (!b || b.tagName === 'A') return;
  const id = (e.target.closest('[data-m]') || { dataset: {} }).dataset.m,
    m = SV.msgs.find(x => x.id === id);
  if (b.tagName === 'IMG') {
    const v = document.createElement('div');
    v.className = 'imgv';
    v.innerHTML = `<img src="${b.src}" alt="">`;
    v.onclick = () => v.remove();
    document.body.appendChild(v);
  } else if (b.dataset.sva === 'more') {
    SV.lim += 60;
    SV.grow = true;
    svListen();
  } else if (b.dataset.rx) svRx(id, b.dataset.rx);
  else if (b.dataset.svgo) {
    const x = $('svl').querySelector(`[data-m="${CSS.escape(b.dataset.svgo)}"]`);
    if (x) {
      x.scrollIntoView({ block: 'center', behavior: 'smooth' });
      x.classList.add('hl');
      setTimeout(() => x.classList.remove('hl'), 1500);
    }
  } else if (b.dataset.svu) svUser(b.dataset.svu, e.clientX, e.clientY);
  else if (m) {
    const k = b.dataset.svm,
      r = b.getBoundingClientRect();
    if (k === 'q') svRx(id, b.dataset.e);
    else if (k === 're') svReply(m);
    else if (k === 'ed') svEdit(m);
    else if (k === 'fw') svFwd(m);
    else if (k === 'rx')
      showMenu(r.left, r.bottom, [{ chips: SVRX.map(x => ({ l: x, f: () => svRx(id, x) })), lbl: tr('Reaction'), emo: 1 }]);
    else showMenu(r.left, r.bottom, svMsgItems(m));
  }
});
/* #участники, закреплённое, кто в сети */
const SVP = { on: 'Online', idle: 'Away', dnd: 'Do not disturb', off: 'Invisible' };
SV.st0 = libR('voxelify-svst', 'on');
/* живой статус человека для списков: эмодзи и текст, пока не вышел срок */
const svStTxt = u => {
  const p = svU(u);
  return stLive(p) ? [p.ste, p.status].filter(Boolean).join(' ') : '';
};
const svSt = u => {
    if (u === SV.uid) return SV.st0;
    const p = SV.pres[u];
    return prOn(p) ? p.st : 'off';
  },
  svDot = u => `<span class="svdot ${svSt(u)}">${svAv(u, 34)}<i></i></span>`;
/* человек в сети, если отметка свежая и он не ушёл. Целое время значит «я здесь», время с половинкой (…,5) — «я ушёл» */
const prOn = p => !!p && p.st !== 'off' && !!SVP[p.st] && !(+p.at % 1) && Date.now() - (+p.at || 0) < 300000;
/* «в сети», «был(а) 5 мин назад», «был(а) вчера в 21:40», «был(а) давно» */
function prTxt(p) {
  if (prOn(p)) return tr(SVP[p.st]);
  const at = Math.floor((p && +p.at) || 0),
    m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return tr('last seen just now');
  if (m < 60) return trf('last seen {n} min ago', { n: m });
  const d = new Date(at),
    day = new Date();
  day.setHours(0, 0, 0, 0);
  const t = d.toLocaleTimeString(cfg.lang, { hour: '2-digit', minute: '2-digit' }),
    ago = (day - at) / 864e5;
  if (ago <= 0) return trf('last seen today at {t}', { t });
  if (ago <= 1) return trf('last seen yesterday at {t}', { t });
  return tr(ago < 7 ? 'last seen this week' : ago < 30 ? 'last seen this month' : 'last seen a long time ago');
}
/* раз в две минуты сообщает «я в сети» */
const PRB = { at: 0, tm: 0 };
async function svBeat() {
  const u = myUid();
  if (!u || !FB || !cbkCan() || SV.st0 === 'off' || (document.hidden && !SVV.ch)) return;
  /* ни друзей, ни серверов: показывать почти некому, хватит редкой отметки */
  if (!SV.my.length && !Object.keys(SOC.fr).length && Date.now() - PRB.at < 1800000) return;
  PRB.at = Date.now();
  try {
    await FB.db.collection('pres').doc(u).set({ st: SV.st0, at: Date.now() });
  } catch (e) {}
}
setInterval(svBeat, 120000);
setTimeout(svBeat, 9000);
/* окно закрыли или свернули: сразу «был(а) только что». Если Voxelify открыт на другом устройстве, человек остаётся в сети */
function prGone() {
  const u = myUid();
  if (!u || !FB || !PRB.at || SV.st0 === 'off' || SVV.ch || CALL.id) return;
  if (Object.entries(DEV.list).some(([id, d]) => id !== DEV.id && d && Date.now() - (+d.at || 0) < 60000)) return;
  FB.db
    .collection('pres')
    .doc(u)
    .set({ st: SV.st0, at: Date.now() + 0.5 })
    .catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  clearTimeout(PRB.tm);
  if (document.hidden) PRB.tm = setTimeout(prGone, 30000);
  else if (PRB.at) svBeat();
});
addEventListener('pagehide', prGone);
/* #друзья: кто в сети. Обновляется раз в минуту, пока открыты чаты */
const PRF = { at: 0, x: '', un: null };
async function prFriends() {
  const me = myUid();
  if (!me || !FB || document.hidden || $('chats').hidden || Date.now() - PRF.at < 55000) return;
  const L = Object.entries(SOC.fr)
    .filter(([, f]) => f.st === 'ok')
    .map(([id]) => pairOther(id, me));
  if (!L.length) return;
  PRF.at = Date.now();
  try {
    const FP = firebase.firestore.FieldPath.documentId();
    await Promise.all(
      Array.from({ length: Math.ceil(L.length / 10) }, async (_, i) => {
        const part = L.slice(i * 10, i * 10 + 10),
          q = await FB.db.collection('pres').where(FP, 'in', part).get();
        for (const u of part) delete SV.pres[u];
        q.docs.forEach(d => (SV.pres[d.id] = d.data()));
      })
    );
    chatsDraw();
  } catch (e) {}
}
setInterval(prFriends, 60000);
/* открытый чат: статус друга меняется сразу */
function prWatch(u) {
  if (PRF.un) PRF.un();
  PRF.un = null;
  PRF.x = u || '';
  if (!u || !FB) return;
  PRF.un = FB.db
    .collection('pres')
    .doc(u)
    .onSnapshot(
      d => {
        if (d.exists) SV.pres[u] = d.data();
        else delete SV.pres[u];
        dmHead();
      },
      () => {}
    );
}
setInterval(() => {
  if (PRF.x && !document.hidden) dmHead();
}, 30000);
/* кто из участников в сети */
async function svPres(force) {
  if (!SV.sid || !svD() || (!force && SV.pane !== 'mem') || Date.now() - (SV.pt || 0) < (force ? 20000 : 110000)) return;
  SV.pt = Date.now();
  const L = Object.keys(SV.mem[SV.sid] || {})
    .filter(u => u !== SV.uid)
    .slice(0, 100);
  try {
    const FP = firebase.firestore.FieldPath.documentId();
    for (let i = 0; i < L.length; i += 10) {
      const q = await FB.db
        .collection('pres')
        .where(FP, 'in', L.slice(i, i + 10))
        .get();
      q.docs.forEach(d => (SV.pres[d.id] = d.data()));
    }
    svDraw();
  } catch (e) {}
}
setInterval(() => {
  if (!$('svd').hidden && !document.hidden) svPres();
}, 120000);
/* меню статуса у своего имени */
function svPresMenu(r) {
  showMenu(
    r.left,
    r.top,
    Object.entries(SVP).map(([q, n]) => ({ ic: q === SV.st0 ? 'check' : 'user', l: tr(n), f: () => svSetSt(q) }))
  );
}
async function svSetSt(k) {
  SV.st0 = k;
  libW('voxelify-svst', k);
  svDraw();
  ntSave();
  if (k === 'off') lnPush(null);
  try {
    const R = FB.db.collection('pres').doc(SV.uid);
    k === 'off' ? await R.delete() : await R.set({ st: k, at: Date.now() });
  } catch (e) {}
}
/* Боковое окно сервера: участники, закреплённые, ветка, поиск, сохранённые. Все шаги по порядку */
function svPane() {
  /* поиск по серверу */
  if (SV.pane === 'sr') return svPaneSearch();
  /* сохранённые сообщения */
  if (SV.pane === 'bm') {
    $('svp').hidden = false;
    svBmDraw();
    return;
  }
  /* журнал, события и опросы рисуют себя сами */
  if (SV.pane === 'log' || SV.pane === 'ev' || SV.pane === 'pl') return;
  /* ветка сообщения */
  if (SV.pane === 'th' && SV.th) return svPaneThread();
  if (SV.pane !== 'th') svPaneThreadEnd();
  svPaneMain();
  if (SV.pane === 'mem') {
    /* чем занят человек, вместо статуса */
    svPaneListening();
  }
}
/* основа: участники или закреплённые */
function svPaneMain() {
  const P = $('svp');
  P.hidden = !SV.pane || !SV.sid;
  if (P.hidden) return;
  const x = `<div class="svn"><b>${esc(SV.pane === 'mem' ? trf('{n} members', { n: Object.keys(SV.mem[SV.sid] || {}).length }) : tr('Pinned'))}</b><button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div>`;
  if (SV.pane === 'mem') {
    const M = Object.entries(SV.mem[SV.sid] || {}),
      R = svRoles(),
      grp = [
        ...R.map(([r, d]) => [
          d.n,
          M.filter(([u, m]) => (R.find(([q]) => (m.r || []).includes(q)) || [])[0] === r && svSt(u) !== 'off')
        ]),
        [tr('Online'), M.filter(([u, m]) => !R.some(([q]) => (m.r || []).includes(q)) && svSt(u) !== 'off')],
        [tr('Offline'), M.filter(([u]) => svSt(u) === 'off')]
      ];
    P.innerHTML =
      x +
      `<div class="svml">${grp
        .filter(g => g[1].length)
        .map(
          ([n, l]) =>
            `<h4>${esc(n)} — ${l.length}</h4>` +
            l
              .map(
                ([u]) =>
                  `<button class="svu" data-svu="${u}">${svDot(u)}<span><b style="${svCol(u) ? 'color:' + svCol(u) : ''}">${esc(svU(u).name || '')}${svD().own === u ? ' 👑' : ''}</b><small>${esc(svStTxt(u) || '@' + svU(u).handle)}</small></span></button>`
              )
              .join('')
        )
        .join('')}</div>${gcIs(SV.sid) ? `<button class="tg gcinv" data-sva="gcinv">${ico('userplus')} ${esc(tr('Add friends'))}</button>` : ''}`;
  } else
    P.innerHTML =
      x +
      `<div class="svml">${(SV.pins || []).map(m => `<button class="svq pin" data-svgo="${esc(m.id)}"><b>${esc(svU(m.from).name || '')}</b> <small>${hhmm(m.at)}</small><br>${esc(splMask(m.text || (m.img ? tr('Photo') : tr('sticker'))))}</button>`).join('') || `<p class="hint">${esc(tr('Nothing is pinned.'))}</p>`}</div>`;
}
$('svp').addEventListener('click', e => {
  const b = e.target.closest('[data-svu],[data-svgo],[data-sva]');
  if (!b) return;
  if (b.dataset.svu) svUser(b.dataset.svu, e.clientX, e.clientY);
  else if (b.dataset.sva === 'gcinv') grAdd(SV.sid);
  else if (b.dataset.sva) {
    SV.pane = '';
    grPaneSave();
    svDraw();
  } else {
    const x = $('svl').querySelector(`[data-m="${CSS.escape(b.dataset.svgo)}"]`);
    if (x) x.scrollIntoView({ block: 'center' });
    if (innerWidth <= 700) {
      SV.pane = '';
      svDraw();
    }
  }
});
/* Меню участника. Пункты собирает svUserItems, в конце — пункты команды Voxelify */
async function svUser(u, x, y, row) {
  let team = [];
  try {
    if (isStaffMod()) team = await modItems(u);
  } catch (e) {}
  showMenu(x, y, [...svUserItems(u), ...team], row || null);
}
/* пункты меню сервера (нажатие на его название) */
function svMenuItems() {
  const s = SV.sid,
    d = svD();
  return [
    { ic: 'userplus', l: tr('Invite'), f: svInv },
    ...(svCan('ch') && !(d && d.g) ? [{ ic: 'list', l: tr('Add a category'), f: svAddCat }] : []),
    ...(d && d.rules && !d.g ? [{ ic: 'list', l: tr('Server rules'), f: svRulesShow }] : []),
    { ic: 'calendar', l: tr('Events'), f: svEvOpen },
    { ic: 'note', l: tr('Server playlist'), f: svPlOpen },
    ...(svCan('adm')
      ? [
          { ic: 'list', l: tr('Audit log'), f: svLogOpen },
          { ic: 'gear', l: tr(d && d.g ? 'Group settings' : 'Server settings'), f: svSet }
        ]
      : /* право выгонять без права на настройки: список забаненных отдельно */
        d && !d.g && svCan('kick')
        ? [{ ic: 'userx', l: tr('Banned people'), f: svBansOpen }]
        : []),
    {
      ic: 'check',
      l: tr('Mark as read'),
      f: () => {
        for (const c in SV.st[SV.sid] || {}) svSeen(SV.sid, c, +SV.st[SV.sid][c].at || 0);
        svDraw();
      }
    },
    { ic: 'bmark', l: tr('Saved messages'), f: svBmOpen },
    /* уведомления */
    ...svNtfItems(s + '/*'),
    /* у группы нет прозвищ и ролей */
    ...(d && !d.g ? [{ ic: 'edit', l: tr('Nickname on this server'), f: svNickEd }] : []),
    ...(d && !d.g && svPickL(s).length ? [{ ic: 'award', l: tr('Pick roles'), f: svPickEd }] : []),
    ...(svOwn()
      ? []
      : [
          { sep: 1 },
          d && d.g
            ? { ic: 'x', l: tr('Leave the group'), danger: 1, f: () => ask('Leave the group?', svLeave, 'Leave') }
            : { ic: 'x', l: tr('Leave the server'), danger: 1, f: () => ask('Leave the server?', svLeave, 'Leave') }
        ])
  ];
}
/* выйти с сервера */
async function svLeave() {
  const s = SV.sid;
  try {
    if (SVV.sid === s) await svvLeave();
    if (!(SV.mem[s] || {})[SV.uid]) {
      svAdmClose(s);
      return;
    }
    SV.bye = s;
    await svRef(s).collection('mem').doc(SV.uid).delete();
    svForget(s);
  } catch (x) {
    svErr(x);
  }
}
/* пункты меню канала */
function svChanItems(c) {
  const s = SV.sid;
  return [
    {
      ic: 'check',
      l: tr('Mark as read'),
      f: () => {
        const q = (SV.st[s] || {})[c];
        if (q) svSeen(s, c, +q.at || 0);
        svDraw();
      }
    },
    ...svNtfItems(s + '/' + c),
    ...(svCan('msg') && ((svD().ch || {})[c] || {}).t === 't' && !svIsFo(c)
      ? [{ sep: 1 }, { ic: 'trash', l: tr('Clear messages'), danger: 1, f: () => svClear(c) }]
      : [])
  ];
}
function svUR(u) {
  const s = SV.sid;
  $('svq').querySelector('h2').textContent = tr('Roles');
  const draw = () => {
    const m = (SV.mem[s] || {})[u] || {};
    $('svqb').innerHTML = svRoles(s)
      .filter(([r]) => svOwn(s) || !((svD(s).P || {}).adm || []).includes(r))
      .map(
        ([r, d]) =>
          `<button class="adcr" data-r="${r}" role="switch" aria-checked="${(m.r || []).includes(r)}"><span><b style="color:${esc(d.c || '')}">${esc(d.n)}</b></span><i class="adsw${(m.r || []).includes(r) ? ' on' : ''}"></i></button>`
      )
      .join('');
  };
  draw();
  showAnim($('svq'));
  $('svqb').onclick = async e => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    const m = (SV.mem[s] || {})[u];
    if (!m) return;
    const r = new Set(m.r || []);
    r.has(b.dataset.r) ? r.delete(b.dataset.r) : r.add(b.dataset.r);
    try {
      await svRef(s)
        .collection('mem')
        .doc(u)
        .update({ r: [...r].slice(0, 20) });
      svLog(
        'roles',
        u,
        [...r]
          .map(x => ((svD(s).roles || {})[x] || {}).n)
          .filter(Boolean)
          .join(', ')
      );
      m.r = [...r];
      draw();
    } catch (x) {
      svErr(x);
    }
  };
}
$('svq').addEventListener('vxclose', () => {
  $('svqb').onclick = null;
});
/* #создание, вход, приглашения */
/* Создать сервер. Все шаги по порядку */
async function svMake(n) {
  /* какая заготовка выбрана */
  const { k, before } = svMakeBefore();
  /* можно ли этому человеку ещё один сервер */
  if (svMakeStop()) return;
  await svMakeMain(n);
  /* каналы из заготовки */
  await svMakeTpl(k, before);
}
/* основа: создать сервер */
async function svMakeMain(n) {
  if (SV.my.length >= 50) return;
  const s = svId(14),
    at = Date.now(),
    c1 = svId(6),
    c2 = svId(6),
    d = {
      n: n.slice(0, 40),
      ic: '',
      own: SV.uid,
      at,
      ch: { [c1]: { n: tr('general'), t: 't', o: 1 }, [c2]: { n: tr('Voice'), t: 'v', o: 1 } },
      roles: {},
      P: { adm: [], ch: [], kick: [], msg: [] },
      chp: {},
      cho: {}
    };
  try {
    const B = FB.db.batch();
    B.set(svRef(s), d);
    B.set(svRef(s).collection('mem').doc(SV.uid), { r: [], at });
    await B.commit();
    SV.my = [...SV.my, s];
    await FB.db.collection('mysv').doc(SV.uid).set({ l: SV.my });
    svOn(s);
    SV.d[s] = d;
    SV.mem[s] = { [SV.uid]: { r: [], at } };
    svPick(s);
  } catch (e) {
    svErr(e);
  }
}
/* войти на сервер по приглашению */
async function svJoin(code) {
  code = (String(code).match(/([a-z0-9]{10})\/?$/i) || [])[1];
  if (!code) {
    toast(tr('This invite does not work'));
    return;
  }
  code = code.toLowerCase();
  try {
    if (!FB) await fbInit();
    const u = myUid();
    if (!u) {
      toast(tr('Sign in to use servers'));
      sessionStorage.setItem('vx-svj', code);
      return;
    }
    svStart();
    const i = await FB.db.collection('svinv').doc(code).get();
    if (!i.exists) {
      toast(tr('This invite does not work'));
      return;
    }
    const x = i.data();
    if (SV.my.includes(x.sid)) {
      svOpen(x.sid);
      return;
    }
    if ((+x.exp && +x.exp < Date.now()) || (+x.max && (+x.u || 0) >= +x.max)) {
      toast(tr('This invite has expired'));
      return;
    }
    ask(
      trf('Join the server “{name}”?', { name: String(x.n || '').slice(0, 40) }),
      async () => {
        try {
          const B = FB.db.batch();
          B.set(svRef(x.sid).collection('mem').doc(u), { r: [], at: Date.now(), inv: code });
          if (+x.max) B.update(FB.db.collection('svinv').doc(code), { u: (+x.u || 0) + 1 });
          await B.commit();
          SV.my = [...new Set([...SV.my, x.sid])].slice(0, 50);
          await FB.db.collection('mysv').doc(u).set({ l: SV.my });
          svOn(x.sid);
          showAnim($('svd'));
          SV.sid = '';
          const t0 = Date.now(),
            w = setInterval(() => {
              if (svD(x.sid) && SV.mem[x.sid]) {
                clearInterval(w);
                svPick(x.sid);
              } else if (Date.now() - t0 > 8000) clearInterval(w);
            }, 150);
        } catch (e) {
          toast(
            tr(
              e && e.code === 'permission-denied'
                ? 'You can’t join this server'
                : 'Couldn’t reach Google. Check the internet and try again.'
            )
          );
        }
      },
      'Join'
    );
  } catch (e) {
    svErr(e);
  }
}
/* Приглашение на сервер. Все шаги по порядку */
async function svInv() {
  await svInvMain();
  /* ссылка со сроком и числом людей */
  svInvLimits();
}
/* основа: создать приглашение */
async function svInvMain() {
  const s = SV.sid,
    d = svD();
  let code = (SV.inv || {})[s];
  try {
    if (!code) {
      code = svId(10);
      await FB.db.collection('svinv').doc(code).set({ sid: s, n: d.n, by: SV.uid, at: Date.now() });
      SV.inv = { ...SV.inv, [s]: code };
    }
    const url = location.origin + location.pathname + '#sv=' + code;
    $('svq').querySelector('h2').textContent = tr('Invite');
    $('svqb').innerHTML =
      `<input class="num txt" readonly value="${esc(url)}"><div class="set-actions"><button id="svic">${esc(tr('Copy link'))}</button></div>`;
    showAnim($('svq'));
    $('svic').onclick = () =>
      navigator.clipboard
        ? navigator.clipboard
            .writeText(url)
            .then(() => toast(tr('Copied')))
            .catch(() => toast(url))
        : toast(url);
  } catch (e) {
    svErr(e);
  }
}
const svHash = () => {
  const m = location.hash.match(/^#sv=([a-z0-9]{10})$/i);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search);
    if (accCur() && accCur().google) setTimeout(() => svJoin(m[1]), 1500);
    else {
      try {
        sessionStorage.setItem('vx-svj', m[1]);
      } catch (e) {}
      toast(tr('Sign in to use servers'));
    }
  }
};
addEventListener('hashchange', svHash);
setTimeout(svHash, 0);
/* #настройки сервера */
const SVPN = [
  ['adm', 'Administrator', 'Everything except deleting the server'],
  ['ch', 'Manage channels', ''],
  ['kick', 'Kick and ban', ''],
  ['msg', 'Manage messages', 'Pin, delete, @all']
];
/* открыть настройки сервера */
function svSet() {
  const d = svD();
  if (!d || !svCan('adm')) return;
  showAnim($('svs'));
  svSetDraw();
}
/* Настройки сервера. Все шаги по порядку */
async function svSetDraw() {
  const top = $('svsb').scrollTop;
  await svSetSteps();
  /* страница перерисована целиком: вернуться на то же место */
  $('svsb').scrollTop = top;
}
async function svSetSteps() {
  const main = svSetMain();
  /* музыка сервера: рисуется сразу, не дожидаясь списка банов */
  try {
    muSvDraw();
  } catch (e) {}
  await main;
  /* эмодзи сервера */
  svSetEmoji();
  /* группе хватает имени, значка, эмодзи и удаления */
  if ((svD() || {}).g) return;
  /* правила и описание */
  svSetRules();
  /* автомодерация и журнал */
  svSetAutomod();
  /* публикация в каталоге */
  svSetPublic();
  /* вид сервера */
  svSetLook();
  /* готовые баннеры */
  svSetBanners();
  /* приветствие новичков */
  svSetWelcome();
  /* вебхуки */
  svSetHooks();
  /* роли, которые выбирают сами */
  svSetPick();
  /* статистика и вопросы при входе */
  svSetStats();
}
/* основа: настройки сервера */
async function svSetMain() {
  const s = SV.sid,
    d = svD();
  if (!d) return;
  const B = $('svsb'),
    t = B.scrollTop;
  B.innerHTML = `<div class="svtop"><button class="svi" data-ss="ic" aria-label="${esc(tr('Picture'))}">${svPic(d, 64)}</button><input id="ssn" class="num txt" maxlength="40" value="${esc(d.n)}" aria-label="${esc(tr('Name'))}"><input type="file" id="ssf" accept="image/*" hidden></div>${d.g ? '' : `<h4>${esc(tr('Roles'))}</h4>`}${(d.g
    ? []
    : svRoles(s)
  )
    .map(([r, x]) => {
      const top = ((d.P || {}).adm || []).includes(r),
        lock = top && !svOwn();
      return `<details class="ssr" data-r="${r}"${SV.ro === r ? ' open' : ''}><summary><i style="background:${esc(/^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#888')}"></i>${esc(x.n)}</summary>${
        lock
          ? `<p class="hint">${esc(tr('Only the owner can change this role.'))}</p>`
          : `<div class="rb"><input class="num txt" data-ss="rn" maxlength="24" value="${esc(x.n)}"><input type="color" data-ss="rc" value="${esc(/^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#8b5cf6')}"><button class="g" data-ss="up" aria-label="${esc(tr('Move up'))}">↑</button><button class="g" data-ss="rd" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button></div>${SVPN.filter(
              p => p[0] !== 'adm' || svOwn()
            )
              .map(
                ([p, n, h]) =>
                  `<button class="adcr" data-ss="p" data-p="${p}" role="switch" aria-checked="${((d.P || {})[p] || []).includes(r)}"><span><b>${esc(tr(n))}</b>${h ? `<small>${esc(tr(h))}</small>` : ''}</span><i class="adsw${((d.P || {})[p] || []).includes(r) ? ' on' : ''}"></i></button>`
              )
              .join('')}`
      }</details>`;
    })
    .join(
      ''
    )}${d.g ? '' : `<button class="tg" data-ss="ra">${ico('plus')} ${esc(tr('Add a role'))}</button>`}<h4>${esc(tr('Banned people'))}</h4><div id="ssb"></div>${svOwn() ? `<h4>${esc(tr('Danger zone'))}</h4><button class="tg danger" data-ss="del">${esc(tr(d.g ? 'Delete the group' : 'Delete the server'))}</button>` : ''}`;
  B.scrollTop = t;
  svBansDraw('ssb');
}
/* сохранить поля сервера; a и x — вид записи в журнале и подробности, без них это «настройки» и список полей */
async function svUpd(o, a, x) {
  try {
    await svRef(SV.sid).update(o);
    svLog(a || 'settings', '', x || Object.keys(o).join(', '));
    Object.assign(svD(), o);
  } catch (e) {
    svErr(e);
  }
  svSetDraw();
  svDraw();
}
$('svsb').addEventListener('click', e => {
  const b = e.target.closest('[data-ss]');
  if (!b) return;
  const k = b.dataset.ss,
    d = svD(),
    r = (b.closest('[data-r]') || { dataset: {} }).dataset.r,
    roles = JSON.parse(JSON.stringify(d.roles || {})),
    P = JSON.parse(JSON.stringify(d.P || {}));
  if (r) SV.ro = r;
  if (k === 'ic') $('ssf').click();
  else if (k === 'ra') {
    if (Object.keys(roles).length >= 25) return;
    svAsk(
      'Add a role',
      '',
      'Name',
      n => {
        const id = svId(6);
        roles[id] = { n: n.slice(0, 24), c: PCOL[Object.keys(roles).length % PCOL.length], o: Object.keys(roles).length + 1 };
        SV.ro = id;
        svUpd({ roles }, 'radd', roles[id].n);
      },
      24
    );
  } else if (k === 'p') {
    const l = new Set(P[b.dataset.p] || []);
    l.has(r) ? l.delete(r) : l.add(r);
    P[b.dataset.p] = [...l];
    svUpd({ P }, '', [(roles[r] || {}).n, 'P'].join(', '));
  } else if (k === 'up') {
    const L = svRoles().map(x => x[0]),
      i = L.indexOf(r);
    if (i > 0) {
      [L[i - 1], L[i]] = [L[i], L[i - 1]];
      L.forEach((x, j) => (roles[x].o = j + 1));
      svUpd({ roles });
    }
  } else if (k === 'rd')
    ask('Delete this role?', () => {
      const n = (roles[r] || {}).n;
      delete roles[r];
      for (const p in P) P[p] = P[p].filter(x => x !== r);
      svUpd({ roles, P }, 'rdel', n);
    });
  else if (k === 'ub') svUnban(b.dataset.u, 'ssb');
  else if (k === 'del')
    ask(
      (svD() || {}).g
        ? 'Delete the group for everyone? This cannot be undone.'
        : 'Delete the server for everyone? This cannot be undone.',
      async () => {
        const s = SV.sid;
        try {
          await svRef(s).delete();
          vxHide('svs');
          svForget(s);
        } catch (x) {
          svErr(x);
        }
      },
      'Delete',
      true
    );
});
$('svsb').addEventListener('change', async e => {
  const t = e.target,
    d = svD();
  if (t.id === 'ssn') {
    const n = t.value.trim().slice(0, 40);
    if (n) svUpd({ n });
  } else if (t.id === 'ssf') {
    const f = t.files[0];
    if (!f) return;
    const im = await imgShrink(f, 192, 60000);
    if (im) svUpd({ ic: im });
  } else if (t.dataset.ss === 'rn' || t.dataset.ss === 'rc') {
    const r = t.closest('[data-r]').dataset.r,
      roles = JSON.parse(JSON.stringify(d.roles));
    if (t.dataset.ss === 'rn') {
      const v = t.value.trim().slice(0, 24);
      if (!v) return;
      roles[r].n = v;
    } else roles[r].c = t.value;
    SV.ro = r;
    svUpd({ roles });
  }
});
/* что поменялось в канале, для журнала: имя (старое → новое) и названия полей */
function svChX(c, o) {
  const a = (svD().ch || {})[c] || {},
    b = (o.ch || {})[c] || a,
    k = o.ch ? ['tp', 'sl', 'cat', 'fo', 'an', 'lim', 'o'].filter(x => a[x] !== b[x]) : Object.keys(o);
  return ['#' + a.n + (b.n !== a.n ? ' → #' + b.n : ''), ...k].join(', ');
}
/* Изменить канал. Все шаги по порядку */
function svChEd(c) {
  /* какой канал меняем */
  svLimC = c;
  svChEdMain(c);
  /* переключатель «Канал»: пишут только админы */
  svChEdNews(c);
  /* переключатель «Форум» */
  svChEdForum(c);
  /* предел людей */
  svLimUI();
}
/* основа: изменить канал */
function svChEdMain(c) {
  const d = svD(),
    x = d.ch[c];
  $('svq').querySelector('h2').textContent = tr('Channel');
  const draw = () => {
    const ch = svD().ch[c];
    if (!ch) return;
    const sel = (k, t) =>
      svRoles().length
        ? `<h4>${esc(tr(t))}</h4>${svRoles()
            .map(([r, q]) => {
              const on = ((svD()[k] || {})[c] || []).includes(r);
              return `<button class="adcr" data-k="${k}" data-r="${r}" role="switch" aria-checked="${on}"><span><b>${esc(q.n)}</b></span><i class="adsw${on ? ' on' : ''}"></i></button>`;
            })
            .join('')}`
        : '';
    $('svqb').innerHTML =
      `<label class="fld"><span>${esc(tr('Name'))}</span><input id="svcn" class="num txt" maxlength="40" value="${esc(ch.n)}"></label>${ch.t === 't' ? `<label class="fld"><span>${esc(tr('Topic'))}</span><input id="sct" class="num txt" maxlength="100" value="${esc(ch.tp || '')}"></label>` : ''}${svCatSel(c, ch)}${svSlowSel(ch)}${sel('chp', 'Only these roles see it')}${ch.t === 't' ? sel('cho', 'Only these roles write') : ''}<div class="rb"><button class="tg" data-k="up">${esc(tr('Move up'))}</button><button class="tg danger" data-k="del">${esc(tr('Delete'))}</button></div>`;
  };
  draw();
  showAnim($('svq'));
  const up = async o => {
    const lx = svChX(c, o);
    try {
      await svRef(SV.sid).update(o);
      svLog('channel', '', lx);
      Object.assign(svD(), o);
    } catch (e) {
      svErr(e);
    }
    draw();
    svDraw();
  };
  $('svqb').onclick = e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const k = b.dataset.k,
      d = svD();
    if (k === 'del')
      ask('Delete this channel?', () => {
        const ch = { ...d.ch },
          chp = { ...d.chp },
          cho = { ...d.cho };
        delete ch[c];
        delete chp[c];
        delete cho[c];
        vxHide('svq');
        svUpd({ ch, chp, cho }, 'chdel', '#' + d.ch[c].n);
      });
    else if (k === 'up') {
      const L = svChs(SV.sid, x.t).map(q => q[0]),
        i = L.indexOf(c);
      if (i > 0) {
        [L[i - 1], L[i]] = [L[i], L[i - 1]];
        const ch = JSON.parse(JSON.stringify(d.ch));
        L.forEach((q, j) => (ch[q].o = j + 1));
        up({ ch });
      }
    } else {
      const m = JSON.parse(JSON.stringify(d[k] || {})),
        l = new Set(m[c] || []);
      l.has(b.dataset.r) ? l.delete(b.dataset.r) : l.add(b.dataset.r);
      m[c] = [...l];
      up({ [k]: m });
    }
  };
  $('svqb').onchange = e => {
    const ch = JSON.parse(JSON.stringify(svD().ch));
    if (e.target.id === 'svcn') {
      const v = e.target.value.trim().slice(0, 40);
      if (!v) return;
      ch[c].n = v;
    } else if (e.target.id === 'sct') ch[c].tp = e.target.value.trim().slice(0, 100);
    else if (e.target.id === 'scat') {
      if (e.target.value) ch[c].cat = e.target.value;
      else delete ch[c].cat;
    } else if (e.target.id === 'ssl') {
      const v = +e.target.value;
      if (v) ch[c].sl = v;
      else delete ch[c].sl;
    } else return;
    up({ ch });
  };
}
$('svq').addEventListener('vxclose', () => {
  $('svqb').onchange = null;
});
/* #нажатия в колонках */
$('svd').addEventListener('click', async e => {
  const g = s => e.target.closest(s);
  let b;
  if (g('#svl') || g('#svp') || g('#svmen') || g('#chats')) return;
  if ((b = g('[data-svce]'))) {
    svChEd(b.dataset.svce);
  } else if (g('[data-svx]')) svHide();
  else if ((b = g('[data-svs]'))) svPick(b.dataset.svs);
  else if ((b = g('[data-svch]'))) {
    if (SV.cid === b.dataset.svch) {
      SV.view = 'msg';
      svDraw();
      svRead();
    } else svChan(b.dataset.svch);
  } else if ((b = g('[data-svv]'))) {
    const c = b.dataset.svv;
    SVV.ch === c && SVV.sid === SV.sid ? svvStage() : svvJoin(SV.sid, c);
  } else if ((b = g('[data-svu]'))) svUser(b.dataset.svu, e.clientX, e.clientY);
  else if ((b = g('[data-sva]'))) {
    const k = b.dataset.sva,
      r = b.getBoundingClientRect();
    if (k === 'new')
      showMenu(r.right, r.top, [
        { ic: 'users', l: tr('New group'), f: grMake },
        { ic: 'plus', l: tr('Create a server'), f: () => svAsk('Create a server', '', 'Name', svMake) },
        { ic: 'users', l: tr('Join by invite'), f: () => svAsk('Join by invite', '', 'Link or code', svJoin, 120) },
        { ic: 'globe', l: tr('Public servers'), f: svCatOpen }
      ]);
    else if (k === 'make') svAsk('Create a server', '', 'Name', svMake);
    else if (k === 'join') svAsk('Join by invite', '', 'Link or code', svJoin, 120);
    else if (k === 'menu') showMenu(r.left, r.bottom, svMenuItems());
    else if (k === 'cht' || k === 'chv') svAskCh(k);
    else if (k === 'back') {
      SV.view = 'ch';
      svDraw();
    } else if (k === 'mem') {
      SV.pane = SV.pane === 'mem' ? '' : 'mem';
      grPaneSave();
      svDraw();
      svPres(true);
    } else if (k === 'pins') {
      if (SV.pane === 'pins') {
        SV.pane = '';
        svDraw();
        return;
      }
      SV.pane = 'pins';
      SV.pins = [];
      svDraw();
      const c = SV.cid;
      try {
        const q = await svRef(SV.sid).collection('c').doc(c).collection('m').where('pin', '==', true).limit(50).get();
        if (SV.cid === c) {
          SV.pins = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => y.at - x.at);
          svPane();
        }
      } catch (x) {
        svErr(x);
      }
    } else if (/^(pres|mic|head|vo|dmic|dear)$/.test(k)) meBarAct(k, b);
    else if (k === 'rex') {
      SV.re = null;
      if (SV.ed) $('svt').value = '';
      SV.ed = null;
      svReUI();
    }
  }
});
$('svb').onclick = () => svOpen();
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && typeof dmEsc === 'function' && dmEsc(e)) return;
    if (
      e.key !== 'Escape' ||
      $('svd').hidden ||
      !$('ask').hidden ||
      !$('svq').hidden ||
      !$('svs').hidden ||
      !$('vod').hidden ||
      !$('pub').hidden
    )
      return;
    e.stopImmediatePropagation();
    /* открыто «Вместе»: Esc не прячет видео, доску и игру, для этого есть крестик */
    if (VG.k && SVV.ch && !$('svst').hidden) return;
    if (SV.pane) {
      SV.pane = '';
      svDraw();
    } else svHide();
  },
  true
);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    svRead();
    svBeat();
  }
});
setInterval(() => {
  const u = myUid();
  if (u !== SV.uid) {
    if (!u) svStop();
    else if (FB && cbkCan()) svStart();
  }
  let j = '';
  try {
    j = sessionStorage.getItem('vx-svj') || '';
  } catch (e) {}
  if (j && u && SV.uid === u && SV.mys) {
    try {
      sessionStorage.removeItem('vx-svj');
    } catch (e) {}
    svJoin(j);
  }
  $('svb').hidden = !u || !fbOn();
}, 1500);

/* #голосовые каналы: все говорят со всеми напрямую; облако только передаёт данные для соединения */
var SVV = { sid: '', ch: '', s: '', pcs: new Map(), un: null, at: 0, hb: 0, full: false };
const svvIn = (s, c) =>
  Object.entries(SV.v[s] || {})
    .filter(([u, x]) => x.ch === c && (u === SV.uid ? SVV.ch === c : Date.now() - (+x.at || 0) < 260000) && (SV.mem[s] || {})[u])
    .map(([u]) => u);
const svvMe = () => svRef(SVV.sid).collection('v').doc(SV.uid);
/* записать «я в канале»: статус канала и музыкальная комната едут вместе с отметкой времени. Если база не приняла статус канала, пишем без него, чтобы человек не пропал из канала */
async function svvPut() {
  if (!SVV.ch) return;
  const o = { ch: SVV.ch, at: svvAt(), s: SVV.s, ...(T && T.role === 'host' && T.code ? { room: T.code } : {}) };
  try {
    await svvMe().set({ ...o, ...(SVV.vs ? { vs: SVV.vs } : {}) });
  } catch (e) {
    if (!SVV.vs || SVV.s !== o.s) throw e;
    await svvMe().set(o);
    throw e;
  }
}
/* Войти в голосовой канал. Все шаги по порядку */
async function svvJoin(s, c) {
  /* канал полон */
  if (svvJoinFull(s, c)) return;
  /* в тайм-ауте нельзя */
  if (svTo(s)) {
    toast(trf('You are in a timeout until {t}', { t: hhmm(svTo(s)) }));
    return;
  }
  await svvJoinMain(s, c);
  /* время входа для статистики сервера */
  svvJoinTime(s, c);
}
/* основа: войти в голосовой канал */
async function svvJoinMain(s, c) {
  if (CALL.id) {
    toast(tr('You are already in a call'));
    return;
  }
  if (!svSee(c, s)) return;
  if (svvIn(s, c).length >= 10) {
    toast(tr('This channel is full (10 people)'));
    return;
  }
  if (VC.on) vcOff();
  if (SVV.ch) await svvLeave(false, true);
  await turnGet();
  if (!(await meMic())) return;
  Object.assign(SVV, { sid: s, ch: c, s: svId(8), at: Date.now() });
  const R = svRef(s),
    my = SVV.s;
  SVV.un = R.collection('sig')
    .where('to', '==', SV.uid)
    .onSnapshot(
      q => {
        if (SVV.s !== my) return;
        q.docChanges().forEach(k => {
          if (k.type !== 'added') return;
          const x = k.doc.data();
          k.doc.ref.delete().catch(() => {});
          if ((+x.at || 0) >= SVV.at - 15000 && x.ts === my) svvSig(x);
        });
      },
      () => {}
    );
  try {
    await R.collection('v').doc(SV.uid).set({ ch: c, at: Date.now(), s: my });
  } catch (e) {
    svErr(e);
    svvLeave(true);
    return;
  }
  clearInterval(SVV.hb);
  SVV.hb = setInterval(() => {
    svvPut().catch(() => {});
  }, 90000);
  try {
    sfx('pop');
  } catch (e) {}
  svvSync(s);
  svDraw();
  svvStage();
}
/* Выйти из голосового канала. Все шаги по порядку */
async function svvLeave(silent, keep) {
  /* закончить удалённое управление */
  svvLeaveControl();
  /* убрать палец с экрана */
  ptSet(false);
  /* забыть статус канала */
  SVV.vs = '';
  /* закончить «Вместе» */
  vgStop();
  /* записать время в статистику сервера */
  sstVoice(true);
  /* опустить руку */
  ME.hand = false;
  /* был ли я в канале */
  const was = !!SVV.ch;
  await svvLeaveMain(silent, keep);
  /* звук выхода */
  svvLeaveSound(was);
}
/* основа: выйти из голосового канала */
async function svvLeaveMain(silent, keep) {
  if (!SVV.ch) return;
  const R = svvMe();
  clearInterval(SVV.hb);
  if (SVV.un) SVV.un();
  [...SVV.pcs.values()].forEach(rpClose);
  SVV.pcs.clear();
  Object.assign(SVV, { sid: '', ch: '', s: '', un: null });
  if (!keep) meStop();
  svvStageOff();
  svDraw();
  try {
    await R.delete();
  } catch (e) {}
}
/* Соединиться с новыми людьми и отпустить ушедших. Все шаги по порядку */
function svvSync(s) {
  /* был ли я в канале, пока меня не убрали */
  const was = SVV.sid === s && !!SVV.ch && SVV.seen === SVV.s && !(SV.v[s] || {})[SV.uid];
  svvSyncMain(s);
  /* звуки входа и выхода, звонок группы */
  try {
    vxWho(s);
  } catch (e) {}
  try {
    gcSeen(s);
  } catch (e) {}
  /* звук, если вас выгнали */
  if (was) vxSfx('kick');
}
/* основа: соединиться с новыми людьми и отпустить ушедших */
function svvSyncMain(s) {
  if (SVV.sid !== s || !SVV.ch) return;
  const V = SV.v[s] || {},
    me = V[SV.uid];
  if (me && me.s === SVV.s) SVV.seen = SVV.s;
  if (SVV.seen === SVV.s && (!me || me.s !== SVV.s)) {
    toast(tr('You left the voice channel'));
    SVV.seen = '';
    clearInterval(SVV.hb);
    if (SVV.un) SVV.un();
    [...SVV.pcs.values()].forEach(rpClose);
    SVV.pcs.clear();
    Object.assign(SVV, { sid: '', ch: '', s: '', un: null });
    meStop();
    svvStageOff();
    svDraw();
    return;
  }
  const L = svvIn(s, SVV.ch).filter(u => u !== SV.uid);
  for (const [u, p] of [...SVV.pcs]) if (!L.includes(u) || p.ts !== V[u].s) svvDrop(u);
  for (const u of L) if (!SVV.pcs.has(u) && SV.uid < u) svvCall(u);
}
/* соединение с одним участником канала */
function svvPc(u, ts) {
  const sid = SVV.sid,
    ss = SVV.s;
  let buf = [],
    tm = 0;
  const put = o =>
      svRef(sid)
        .collection('sig')
        .add({ from: SV.uid, to: u, at: Date.now(), fs: ss, ts, d: JSON.stringify(o) })
        .catch(() => {}),
    send = d => {
      if (d.ice) {
        buf.push(d.ice);
        clearTimeout(tm);
        tm = setTimeout(() => put({ ices: buf.splice(0) }), 180);
      } else put(d);
    };
  const p = rpNew('s:' + u, send, {
    up: () => svvDraw(),
    dead: () => {
      if (SVV.pcs.get(u) !== p) return;
      svvDrop(u);
      if (SV.uid < u)
        setTimeout(() => {
          if (SVV.s === ss && !SVV.pcs.has(u) && svvIn(sid, SVV.ch).includes(u)) svvCall(u);
        }, 2500);
    }
  });
  p.ts = ts;
  p.early = [];
  SVV.pcs.set(u, p);
  return p;
}
async function svvCall(u) {
  const x = (SV.v[SVV.sid] || {})[u];
  if (!x || !x.s) return;
  const p = svvPc(u, x.s);
  try {
    p.send({ sdp: await rpOffer(p), n: 1 });
  } catch (e) {
    svvDrop(u);
  }
}
async function svvSig(x) {
  let d;
  try {
    d = JSON.parse(x.d);
  } catch (e) {
    return;
  }
  const u = x.from;
  if (!(SV.mem[SVV.sid] || {})[u]) return;
  let p = SVV.pcs.get(u);
  try {
    if (d.sdp && d.n) {
      if (SV.uid < u) return;
      const early = (SVV.early && SVV.early[u]) || [];
      if (p) svvDrop(u);
      p = svvPc(u, x.fs);
      p.send({ sdp: await rpAnswer(p, d.sdp) });
      early.filter(q => q.fs === x.fs).forEach(q => rpSig(p, { ice: q.c }));
      if (SVV.early) delete SVV.early[u];
    } else if (!p) {
      SVV.early = SVV.early || {};
      (SVV.early[u] = SVV.early[u] || []).push(...(d.ices || []).map(c => ({ c, fs: x.fs })));
    } else if (p.ts === x.fs) {
      if (d.ices) for (const c of d.ices) await rpSig(p, { ice: c });
      else await rpSig(p, d);
    }
  } catch (e) {}
}
function svvDrop(u) {
  const p = SVV.pcs.get(u);
  if (p) {
    SVV.pcs.delete(u);
    rpClose(p);
  }
  svvDraw();
}
addEventListener('pagehide', () => {
  if (SVV.ch)
    try {
      svvMe().delete();
    } catch (e) {}
});
/* Громкость человека в голосовом канале. Все шаги по порядку */
function svvVol(u) {
  svvVolMain(u);
  /* кнопка «заглушить для меня» */
  svvVolMute(u);
}
/* основа: громкость человека в голосовом канале */
function svvVolMain(u) {
  const p = SVV.pcs.get(u);
  if (!p) return;
  $('svq').querySelector('h2').textContent = svU(u).name || '';
  $('svqb').innerHTML =
    `<div class="clvol" style="width:100%">${ico('vol')}<input type="range" min="0" max="100" value="${p.vol}" aria-label="${esc(tr('Volume'))}"></div>`;
  $('svqb').querySelector('input').oninput = e => rpVol(p, +e.target.value);
  showAnim($('svq'));
}
/* панель под каналами и сцена с камерами */
/* Панель голоса внизу списка каналов: все кнопки по порядку. Нажатия разбирает svvAct */
function svvBar() {
  const B = $('svvb');
  if (!B) return;
  if (!SVV.ch) {
    B.innerHTML = '';
    return;
  }
  const d = svD(SVV.sid),
    x = d && d.ch[SVV.ch],
    up = [...SVV.pcs.values()],
    ok = up.every(p => p.pc.connectionState === 'connected'),
    /* пока выключен звук, микрофон тоже показан выключенным, как в Discord */
    mute = ME.mute || ME.deaf,
    /* одна кнопка: k — что делает, i — значок, l — подпись, on — горит ли */
    b = (k, i, l, on, c) =>
      `<button class="tg${c || ''}${on ? ' on' : ''}" data-vv="${k}" aria-label="${esc(tr(l))}" title="${esc(tr(l))}">${i[0] === '<' ? i : ico(i)}</button>`,
    L = [
      b('mute', mute ? 'micoff' : 'mic', mute ? 'Turn on my microphone' : 'Turn off my microphone', mute),
      b('deaf', ME.deaf ? 'headoff' : 'head', ME.deaf ? 'Unmute everyone for me' : 'Mute everyone for me', ME.deaf),
      b(
        'ear',
        ME.ear ? 'earplug' : 'ear',
        ME.ear ? 'Take out the earplugs' : 'Earplugs: you hear no one, they still hear you',
        ME.ear
      ),
      b('cam', ME.cam ? 'cam' : 'camoff', ME.cam ? 'Turn the camera off' : 'Turn the camera on', ME.cam)
    ];
  if (navigator.mediaDevices) L.push(b('scr', 'screen', ME.scr ? 'Stop sharing' : 'Share the screen', ME.scr));
  L.push(b('pt', PTI, 'Point at the shared screen', PTON));
  /* управление видно, когда кто-то другой показывает экран */
  if (RC.me || up.some(p => p.st.s)) L.push(b('rc', 'rc', RC.me ? 'End control' : 'Control the screen', RC.me || RC.want));
  L.push(
    b('pad', 'pad', 'Soundpad'),
    b('mus', 'note', svvRoom() ? 'Listen together' : 'Play music for everyone', T || MU.on),
    b('hand', 'hand', ME.hand ? 'Lower the hand' : 'Raise a hand', ME.hand),
    b('vt', 'spark', 'Together', VG.k),
    b('vs', 'edit', 'Channel status', SVV.vs)
  );
  B.innerHTML = `<div class="svvt"><button data-vv="stage"><b class="${ok ? 'ok' : 'mid'}">${esc(tr(ok ? 'Voice connected' : 'Connecting…'))}</b><small>${esc((x ? x.n : '') + ' · ' + (d ? d.n : ''))}</small></button>${b('end', 'phoneoff', 'Disconnect', false, ' danger')}</div><div class="rb">${L.join('')}</div>`;
}
const svvRoom = () => {
  const o = svvIn(SVV.sid, SVV.ch)
    .map(u => (SV.v[SVV.sid] || {})[u].room)
    .find(Boolean);
  return /^[A-Z0-9]{4,10}$/.test(o || '') ? o : '';
};
/* музыка для всех в голосовом канале */
async function svvMusic() {
  const r = svvRoom();
  if (T) {
    if (T.role === 'host') svvPut().catch(() => {});
    showAnim($('tog'));
    togDraw();
    return;
  }
  if (r) {
    togJoin(r);
    showAnim($('tog'));
    return;
  }
  await togHost();
  const w = setInterval(() => {
    if (T && T.code) {
      clearInterval(w);
      svvPut().catch(() => {});
      toast(tr('Music room is open: others can join with the note button'));
    }
  }, 300);
  setTimeout(() => clearInterval(w), 9000);
}
/* Нажатия на кнопки панели голоса. k — какая кнопка, b — она сама, чтобы меню открылось рядом */
function svvAct(k, b) {
  if (k === 'end') svvLeave();
  else if (k === 'mute') vxMuteTap();
  else if (k === 'deaf') vxDeafTap();
  else if (k === 'ear') vxEarTap();
  else if (k === 'cam') meCam(!ME.cam);
  else if (k === 'scr') meScr(!ME.scr);
  else if (k === 'pt') svvPoint();
  else if (k === 'rc') svvControl(b);
  else if (k === 'pad') padPop(b, pnLinks.me);
  else if (k === 'mus') muMenu(b, [{ ic: 'users', l: tr('Listen together'), f: () => svvMusic() }]);
  else if (k === 'hand') svHandSet(!ME.hand);
  else if (k === 'vt') svvTogether(b);
  else if (k === 'vs') svvStatusAsk();
  else if (k === 'stage') svvStage();
}
$('svd').addEventListener('click', e => {
  const b = e.target.closest('[data-vv]');
  if (b) svvAct(b.dataset.vv, b);
});
$('svm').insertAdjacentHTML(
  'beforeend',
  '<div id="svst" hidden><div class="svsh"><b></b><span class="clgap"></span><button class="g" id="svstx"></button></div><div id="svsg"></div></div>'
);
$('svstx').innerHTML = ico('x');
$('svstx').setAttribute('aria-label', tr('Close'));
$('svstx').onclick = () => svvStageOff();
/* большой экран: камеры и трансляции */
function svvStage() {
  $('svst').hidden = false;
  SV.view = 'msg';
  svDraw();
  svvDraw();
}
function svvStageOff() {
  $('svst').hidden = true;
  if (innerWidth <= 700) SV.view = 'ch';
  svDraw();
}
/* Большой экран голосового канала. Все шаги по порядку */
function svvDraw() {
  svvDrawMain();
  /* крупная трансляция */
  try {
    svFocus();
  } catch (e) {}
  /* поднятые руки */
  svvDrawHands();
  /* никто не показывает экран: палец не нужен */
  if (PTON && !$('svsg').querySelector('figure[data-wk$="-s"]')) ptSet(false);
  /* удалённое управление */
  try {
    rcDraw();
  } catch (e) {}
  /* чужой стрим размыт, пока не нажали «Смотреть стрим» */
  try {
    stDeco();
  } catch (e) {}
}
/* основа: большой экран голосового канала */
function svvDrawMain() {
  svvBar();
  if ($('svst').hidden || !SVV.ch) {
    if (!SVV.ch) $('svst').hidden = true;
    return;
  }
  const d = svD(SVV.sid);
  $('svst').querySelector('b').textContent = d && d.ch[SVV.ch] ? d.ch[SVV.ch].n : '';
  const W = [];
  for (const u of svvIn(SVV.sid, SVV.ch)) {
    const me = u === SV.uid,
      p = SVV.pcs.get(u),
      st = me ? { c: !!ME.cam, s: !!ME.scr, m: ME.mute, d: ME.deaf } : p ? p.st : {};
    W.push([u + '-a' + (st.c ? 1 : 0), u, st.c ? (me ? ME.cam : p.ms[1]) : null, st, me && st.c]);
    if (st.s) W.push([u + '-s', u, me ? ME.scr : p.ms[2], st, false]);
  }
  const G = $('svsg'),
    k = W.map(w => w[0]).join();
  if (G._k !== k) {
    G._k = k;
    G.innerHTML = '';
    for (const [wk, u, ms, , mir] of W) {
      const f = document.createElement('figure');
      f.dataset.wk = wk;
      f.innerHTML = `${ms ? `<video autoplay playsinline muted class="${mir ? 'mir' : ''}"></video>` : `<span class="clspk" data-spk="${u === SV.uid ? 'me' : 's:' + u}">${svAv(u, 84)}</span>`}<figcaption></figcaption>`;
      f.dataset.u = u;
      if (ms) {
        const v = f.querySelector('video');
        v.muted = true;
        v.srcObject = ms;
        v.play().catch(() => {});
      }
      G.appendChild(f);
    }
  }
  [...G.children].forEach((f, i) => {
    const [, u, , st] = W[i],
      p = SVV.pcs.get(u),
      h = `${esc(svU(u).name || '')} ${st.m ? ico('micoff') : ''}${st.d ? ico('headoff') : ''}${p && p.pc.connectionState !== 'connected' ? ' …' : ''} <span class="cping" data-ping="s:${esc(u)}"></span>`;
    const c = f.querySelector('figcaption');
    if (c._h !== h) {
      c._h = h;
      c.innerHTML = h;
    }
  });
}
$('svsg').addEventListener('click', e => {
  const f = e.target.closest('figure');
  if (!f) return;
  const v = f.querySelector('video');
  if (v) {
    if (document.fullscreenElement === f) document.exitFullscreen().catch(() => {});
    else if (f.requestFullscreen) f.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  } else if (f.dataset.u !== SV.uid) svUser(f.dataset.u, e.clientX, e.clientY);
});
const callDraw47 = callDraw;
callDraw = function () {
  callDraw47();
  if (SVV.ch) {
    svvDraw();
    svDraw();
  }
};
const vcToggle47 = vcToggle;
vcToggle = async function () {
  if (SVV.ch && !VC.on) await svvLeave();
  return vcToggle47();
};
const callStart47 = callStart;
callStart = async function (...q) {
  if (SVV.ch) await svvLeave();
  await turnGet();
  return callStart47(...q);
};
const callAnswer47 = callAnswer;
callAnswer = async function (...q) {
  if (SVV.ch) await svvLeave();
  await turnGet();
  return callAnswer47(...q);
};
/* пропавшие люди исчезают сами */
setInterval(() => {
  if (SVV.ch) svvSync(SVV.sid);
  if (!$('svd').hidden) svDraw();
}, 30000);

/* #ретранслятор для звонков (TURN) и уведомления: идут через воркер и работают, только когда он настроен */
var TURN = { at: 0, busy: null };
async function wkTok() {
  try {
    return FB && FB.auth.currentUser ? await FB.auth.currentUser.getIdToken() : '';
  } catch (e) {
    return '';
  }
}
/* временный пропуск к ретранслятору (нужен, если напрямую не соединиться) */
function turnGet() {
  const w = AUTH3().worker;
  if (!w || !AUTH3().turn || Date.now() - TURN.at < 6 * 3600000) return Promise.resolve();
  if (TURN.busy) return TURN.busy;
  TURN.busy = (async () => {
    try {
      const t = await wkTok();
      if (!t) return;
      const r = await fetch(w.replace(/\/$/, '') + '/turn', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + t },
        signal: AbortSignal.timeout(5000)
      });
      if (!r.ok) return;
      const j = await r.json(),
        l = [].concat(j.iceServers || []).filter(x => x && x.username && x.credential);
      if (l.length) {
        window.VX_TURN = l;
        TURN.at = Date.now();
        ICE.splice(0, ICE.length, ...voIce());
      }
    } catch (e) {
    } finally {
      TURN.busy = null;
    }
  })();
  return TURN.busy;
}
const togHost47 = togHost;
togHost = async function (...q) {
  await turnGet();
  return togHost47(...q);
};
const togJoin47 = togJoin;
togJoin = async function (...q) {
  await turnGet();
  return togJoin47(...q);
};
const pushCan = () =>
  !!(AUTH3().worker && AUTH3().vapid && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
const pushLast = {};
const callStart48 = callStart;
callStart = async function (to, v) {
  const r = await callStart48(to, v);
  if (CALL.id && CALL.peer === to) pushTo(to, '', 'call');
  return r;
};
async function pushSet(on) {
  try {
    const R = FB.db.collection('push').doc(myUid());
    if (!on) {
      const g = await navigator.serviceWorker.getRegistration(),
        s = g && (await g.pushManager.getSubscription());
      if (s) {
        await s.unsubscribe();
        const d = await R.get();
        await R.set({ subs: ((d.exists && d.data().subs) || []).filter(x => x.endpoint !== s.endpoint) });
      }
      return false;
    }
    if ((await Notification.requestPermission()) !== 'granted') {
      toast(tr('Notifications are blocked in the browser settings'));
      return false;
    }
    const g = await navigator.serviceWorker.ready,
      k = AUTH3().vapid.replace(/-/g, '+').replace(/_/g, '/'),
      s = await g.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: Uint8Array.from(atob(k), c => c.charCodeAt(0))
      }),
      d = await R.get(),
      l = ((d.exists && d.data().subs) || []).filter(x => x.endpoint !== s.endpoint);
    {
      const K = s.toJSON().keys || {};
      l.push({ endpoint: s.endpoint, ...(K.p256dh && K.auth ? { p256dh: K.p256dh, auth: K.auth } : {}) });
    }
    await R.set({ subs: l.slice(-8) });
    return true;
  } catch (e) {
    toast(tr('Couldn’t reach Google. Check the internet and try again.'));
    return false;
  }
}
const voDraw47 = voDraw;
voDraw = async function () {
  await voDraw47();
  if (!pushCan() || !myUid()) return;
  let on = false;
  try {
    const g = await navigator.serviceWorker.getRegistration();
    on = !!(g && (await g.pushManager.getSubscription()));
  } catch (e) {}
  $('vodb').insertAdjacentHTML(
    'beforeend',
    vxSw('vopush', on, 'Notifications when the app is closed', 'Messages, mentions and calls')
  );
};
$('vodb').addEventListener('click', async e => {
  const b = e.target.closest('#vopush');
  if (!b) return;
  b.disabled = true;
  await pushSet(b.getAttribute('aria-checked') !== 'true');
  voDraw();
});
