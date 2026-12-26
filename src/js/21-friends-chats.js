/* ─── Друзья, личные чаты, звонок один на один, стили профиля ─── */
/* ================= #Свечение пасхалки, наклейки и голос в комнате, друзья, чаты, звонки, стили профиля, свои фоны ================= */
Object.assign(IC, {
  chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5z"/>',
  phone:
    '<path d="M5 4h3.5l1.8 4.6-2.3 1.4a11 11 0 0 0 6 6l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
  phoneoff: '<path d="M3.5 13.2c4.6-4.3 12.4-4.3 17 0l-2.2 2.6-3.5-1.3v-2.4a10 10 0 0 0-5.6 0v2.4l-3.5 1.3z"/>',
  smile:
    '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/>',
  micoff:
    '<path d="M9 9v2a3 3 0 0 0 5.1 2.1M15 10V6a3 3 0 0 0-5.7-1.3"/><path d="M18 11a6 6 0 0 1-1.1 3.5M6 11a6 6 0 0 0 9.6 4.8M12 17v4M3 3l18 18"/>',
  userplus: '<circle cx="10" cy="8" r="4"/><path d="M3 20c0-3.6 3.1-6 7-6s7 2.4 7 6M19 8v6M16 11h6"/>',
  userx: '<circle cx="10" cy="8" r="4"/><path d="M3 20c0-3.6 3.1-6 7-6s7 2.4 7 6M17 9l5 5M22 9l-5 5"/>',
  wall: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8.5" r="1.6"/>'
});

/* #пасхалка: вместо маленького сообщения загорается весь экран */
function eggGlow(title, sub) {
  let g = $('eggfl');
  if (!g) {
    g = document.createElement('div');
    g.id = 'eggfl';
    g.setAttribute('role', 'status');
    g.setAttribute('aria-live', 'polite');
    document.body.appendChild(g);
  }
  g.innerHTML = `<div class="egfi">${ico('spark')}<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  g.classList.remove('go');
  void g.offsetWidth;
  g.classList.add('go');
  clearTimeout(g._t);
  g._t = setTimeout(() => g.classList.remove('go'), 3400);
}

/* #выбор наклеек (чат комнаты и личные чаты) */
function stkPick(btn, cb) {
  const ks = Object.keys(STKR).filter(k => unlocked('stk', k));
  let p = $('stkp');
  if (!p) {
    p = document.createElement('div');
    p.id = 'stkp';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', tr('Stickers'));
    document.body.appendChild(p);
  }
  p.innerHTML = `<div class="stkpg">${ks.map(k => `<button data-sk="${k}" aria-label="${esc(k)}">${STKR[k]}</button>`).join('')}</div><small class="hint">${esc(tr('More stickers open with easter eggs and badges.'))}</small>`;
  const r = btn.getBoundingClientRect(),
    w = Math.min(300, innerWidth - 16);
  p.style.width = w + 'px';
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  p.hidden = false;
  const h = p.offsetHeight;
  p.style.top = Math.max(8, r.top - h - 8) + 'px';
  p.onclick = e => {
    const b = e.target.closest('[data-sk]');
    if (!b) return;
    p.hidden = true;
    cb(b.dataset.sk);
  };
  setTimeout(() => {
    const off = e => {
      if (!p.contains(e.target)) {
        p.hidden = true;
        document.removeEventListener('pointerdown', off, true);
      }
    };
    document.addEventListener('pointerdown', off, true);
  }, 0);
}

/* #Слушать вместе: наклейки в чате и голосовой чат */
const togMyId = () => (T ? (T.role === 'host' ? 'host' : T.me) : '');
function togChatDraw() {
  const c = $('tgchat');
  if (!c || !T) return;
  c.innerHTML = T.chat.length
    ? T.chat
        .map(
          x =>
            `<div class="tgcm${x.stk ? ' stkm' : ''}"><b style="color:${x.col}">${esc(x.from)}</b> ${x.stk && STKR[x.stk] ? `<span class="tgstk">${STKR[x.stk]}</span>` : `<span>${esc(x.text)}</span>`}</div>`
        )
        .join('')
    : `<p class="hint">${esc(tr('No messages yet. Say hi!'))}</p>`;
  c.scrollTop = c.scrollHeight;
}
function togChatAdd(x) {
  if (!T) return;
  T.chat.push(x);
  if (T.chat.length > 100) T.chat.shift();
  togChatDraw();
  if ($('tog').hidden && x.from !== profName()) toast(x.from + ': ' + (x.stk ? tr('sticker') : x.text));
}
function togStk(k) {
  if (!T || !STKR[k]) return;
  if (T.role === 'host') {
    const x = { from: profName(), col: profPub().col, text: '', stk: k, ts: Date.now() };
    togChatAdd(x);
    togAll({ t: 'msg', m: x });
  } else {
    const p = T.peers.get(T.host);
    if (p) dcSend(p, { t: 'stkm', k });
  }
}
/* голос: у каждой пары с включённым голосом своё соединение; ведущий передаёт сигналы */
const VC = { on: false, mute: false, stream: null, pcs: new Map(), ids: new Set(), els: new Map() };
function vcSig(to, d) {
  if (!T) return;
  const me = togMyId();
  if (T.role === 'host') {
    const p = T.peers.get(to);
    if (p) dcSend(p, { t: 'vs', from: 'host', d });
  } else {
    const p = T.peers.get(T.host);
    if (p) dcSend(p, { t: 'vs', to, d });
  }
}
function vcAnnounce() {
  if (!T) return;
  const m = { t: 'von', on: VC.on, mute: VC.mute };
  if (T.role === 'host') {
    vcSet('host', VC.on, VC.mute);
    togAll({ t: 'von', id: 'host', on: VC.on, mute: VC.mute });
  } else {
    const p = T.peers.get(T.host);
    if (p) dcSend(p, m);
  }
}
const VMUTE = new Set();
/* поменять громкость человека в голосовом чате */
function vcSet(id, on, mute) {
  if (on) VC.ids.add(id);
  else {
    VC.ids.delete(id);
    vcDrop(id);
  }
  mute ? VMUTE.add(id) : VMUTE.delete(id);
  if (VC.on && on && id !== togMyId() && !VC.pcs.has(id) && togMyId() < id) vcCall(id);
  togRoomDraw();
  vcUI();
}
function vcDrop(id) {
  const pc = VC.pcs.get(id);
  if (pc) {
    try {
      pc.close();
    } catch (e) {}
    VC.pcs.delete(id);
  }
  const el = VC.els.get(id);
  if (el) {
    el.srcObject = null;
    VC.els.delete(id);
  }
  vcUI();
}
/* ниже дополнена 2 раза, все места: node tools/where.js vcUI */
function vcUI() {
  const b = $('tgvoice'),
    m = $('tgmute');
  if (b) {
    b.classList.toggle('on', VC.on);
    b.setAttribute('aria-pressed', VC.on);
    b.innerHTML = `${ico('phone')} ${esc(tr(VC.on ? 'Leave the voice chat' : 'Join the voice chat'))}`;
  }
  if (m) {
    m.hidden = !VC.on;
    m.classList.toggle('on', VC.mute);
    m.innerHTML = ico(VC.mute ? 'micoff' : 'mic');
    m.setAttribute('aria-label', tr(VC.mute ? 'Turn on my microphone' : 'Turn off my microphone'));
  }
  const n = $('tgvn');
  if (n) {
    const k = VC.ids.size;
    n.textContent = k ? trf('In the voice chat: {n}', { n: k }) : '';
    n.hidden = !k;
  }
}
const togData2v = togData2;
togData2 = function (p, m) {
  if (!T) return false;
  if (m.t === 'stkm' && T.role === 'host' && p.ready && STKR[m.k]) {
    const x = { from: p.prof.name, col: p.prof.col, text: '', stk: String(m.k), ts: Date.now() };
    togChatAdd(x);
    togAll({ t: 'msg', m: x });
    return true;
  }
  if (m.t === 'von') {
    if (T.role === 'host') {
      if (!p.ready) return true;
      vcSet(p.id, !!m.on, !!m.mute);
      togAll({ t: 'von', id: p.id, on: !!m.on, mute: !!m.mute }, p.id);
    } else {
      const id = String(m.id || '');
      if (id && id !== T.me) vcSet(id, !!m.on, !!m.mute);
    }
    return true;
  }
  if (m.t === 'vlist' && T.role === 'guest') {
    (Array.isArray(m.l) ? m.l : []).forEach(x => {
      if (x && x.id !== T.me) vcSet(String(x.id), true, !!x.mute);
    });
    return true;
  }
  if (m.t === 'vs') {
    if (T.role === 'host') {
      const to = String(m.to || '');
      if (to === 'host') vcIn(p.id, m.d);
      else {
        const q = T.peers.get(to);
        if (q) dcSend(q, { t: 'vs', from: p.id, d: m.d });
      }
    } else vcIn(String(m.from || ''), m.d);
    return true;
  }
  return togData2v(p, m);
};
/* новый гость узнаёт, кто уже разговаривает */
const togOpened36 = togOpened;
togOpened = function (p) {
  togOpened36(p);
  if (T && T.role === 'host')
    setTimeout(() => {
      if (T && p.dc) dcSend(p, { t: 'vlist', l: [...VC.ids].filter(i => i !== p.id).map(id => ({ id, mute: VMUTE.has(id) })) });
    }, 400);
};
const togDrop36 = togDrop;
togDrop = function (id, q) {
  if (VC.ids.has(id)) {
    VC.ids.delete(id);
    vcDrop(id);
    if (T && T.role === 'host') togAll({ t: 'von', id, on: false });
  }
  return togDrop36(id, q);
};
const togLeave36 = togLeave;
togLeave = function (q) {
  vcOff(true);
  VC.ids.clear();
  VMUTE.clear();
  return togLeave36(q);
};
const togDraw36 = togDraw;
togDraw = function () {
  togDraw36();
  const say = document.querySelector('#togb .tgsay');
  if (say && !$('tgstk')) {
    $('tgheart').insertAdjacentHTML(
      'beforebegin',
      `<button class="g" id="tgstk" aria-label="${esc(tr('Stickers'))}">${ico('smile')}</button>`
    );
    say.insertAdjacentHTML(
      'beforebegin',
      `<div class="rb tgvc"><button class="tg" id="tgvoice"></button><button class="g" id="tgmute" hidden></button><small class="hint" id="tgvn" hidden></small></div>`
    );
    vcUI();
  }
};
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#tgstk')) stkPick(t.closest('#tgstk'), togStk);
  else if (t.closest('#tgvoice')) vcToggle();
  else if (t.closest('#tgmute')) vcMute();
});
const togRoomDraw36 = togRoomDraw;
togRoomDraw = function () {
  togRoomDraw36();
  const box = $('tgmem');
  if (!box || !T) return;
  const L = T.role === 'host' ? togMembers() : T.members;
  box.querySelectorAll('.tgm').forEach((el, i) => {
    const m = L[i];
    if (!m) return;
    const id = m.host ? 'host' : m.id;
    if (VC.ids.has(id) && !el.querySelector('.vcic'))
      el.insertAdjacentHTML(
        'beforeend',
        `<span class="vcic${VMUTE.has(id) ? ' off' : ''}" title="${esc(tr('In the voice chat'))}">${ico(VMUTE.has(id) ? 'micoff' : 'mic')}</span>`
      );
  });
};

/* #стили профиля */
const NST = {
    '': 'Plain',
    glow: 'Glow',
    grad: 'Gradient',
    rainbow: 'Rainbow',
    gold: 'Gold',
    fire: 'Fire',
    ice: 'Ice',
    glitch: 'Glitch'
  },
  NFONT = { '': 'Default', round: 'Rounded', serif: 'Serif', mono: 'Mono', display: 'Display', hand: 'Handwritten' };
/* Стиль карточки человека: форма аватара, стиль и шрифт имени, статус со смайликом */
function custApply(card, p) {
  if (!card || !p) return;
  card.dataset.avs = (AVS[p.avs] && p.avs) || '';
  const b = card.querySelector('.pcn b');
  if (b) {
    b.className = (NST[p.nst] && p.nst ? 'nst-' + p.nst : '') + (NFONT[p.nfont] && p.nfont ? ' nf-' + p.nfont : '');
    b.dataset.t = b.textContent;
  }
  card.querySelector('.pcstat')?.remove();
  /* срок статуса прошёл */
  if (!stLive(p)) return;
  const st = String(p.status || '')
      .trim()
      .slice(0, 60),
    e = String(p.ste || '').slice(0, 8),
    at = card.querySelector('.pch') || card.querySelector('.pcn');
  if ((st || e) && at)
    at.insertAdjacentHTML('afterend', `<p class="pcstat">${e ? `<span class="pcste">${esc(e)}</span> ` : ''}${esc(st)}</p>`);
}
/* выбор стиля имени, шрифта и формы аватара в редакторе */
function custEdUI() {
  const seg = (id, k, O, look) =>
    ($(id).innerHTML = Object.entries(O)
      .map(
        ([v, n]) =>
          `<button class="tg${(prof[k] || '') === v ? ' on' : ''}" data-cu="${k}" data-v="${v}">${v && look ? look(v, esc(tr(n))) : esc(tr(n))}</button>`
      )
      .join(''));
  seg('pfnst', 'nst', NST, (v, n) => `<span class="nst-${v}" data-t="${n}">${n}</span>`);
  seg('pfnfont', 'nfont', NFONT, (v, n) => `<span class="nf-${v}">${n}</span>`);
  seg('pfavs', 'avs', AVS);
  if (document.activeElement !== $('pfstat')) $('pfstat').value = prof.status || '';
}
{
  const done = $('pfdone');
  if (done)
    done.closest('.set-actions').insertAdjacentHTML(
      'beforebegin',
      `<div id="pfcust">
<label class="fld"><span>${esc(tr('Status'))}</span><input type="text" id="pfstat" class="num txt" maxlength="60" autocomplete="off" placeholder="${esc(tr('What’s new with you?'))}"></label>
<div class="fld"><span>${esc(tr('Name style'))}</span><div class="rb wrap" id="pfnst"></div></div>
<div class="fld"><span>${esc(tr('Name font'))}</span><div class="rb wrap" id="pfnfont"></div></div>
<div class="fld"><span>${esc(tr('Avatar shape'))}</span><div class="rb wrap" id="pfavs"></div></div></div>`
    );
}
$('pfcust').addEventListener('click', e => {
  const b = e.target.closest('[data-cu]');
  if (!b) return;
  prof[b.dataset.cu] = b.dataset.v;
  profSave();
  profDraw();
  togProfPush();
});
$('pfstat').oninput = e => {
  prof.status = e.target.value.slice(0, 60);
  profSave();
  custApply($('pcard'), prof);
};

/* #друзья */
const SOC = { fr: {}, chats: {}, unsub: [], uid: '', tab: 'chats', open: '', mUnsub: null, msgs: [], seen: {} };
/* общий номер личного чата двух людей: одинаковый у обоих */
const pairId = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
/* кто второй в личном чате */
const pairOther = (id, u) => id.split('_').find(x => x !== u) || '';
const USERC = {};
/* профиль человека из облака, с памятью, чтобы не качать дважды */
async function userGet(uid) {
  const c = USERC[uid];
  if (c && Date.now() - c.t < 120000) return c.d;
  try {
    if (!FB) await fbInit();
    const s = await FB.db.collection('users').doc(uid).get();
    const d = s.exists ? s.data() : null;
    USERC[uid] = { d, t: Date.now() };
    return d;
  } catch (e) {
    return c ? c.d : null;
  }
}
function frState(uid) {
  const me = myUid();
  if (!me || !uid) return '';
  const f = SOC.fr[pairId(me, uid)];
  if (!f) return '';
  return f.st === 'ok' ? 'ok' : f.by === me ? 'out' : 'in';
}
/* начать следить за друзьями и чатами */
function socStart() {
  const u = myUid();
  if (u === SOC.uid) return;
  socStop();
  SOC.uid = u;
  if (!u || !fbOn() || !FB) return;
  const D = FB.db;
  SOC.unsub.push(
    D.collection('fr')
      .where('u', 'array-contains', u)
      .onSnapshot(
        s => {
          const old = SOC.fr;
          SOC.fr = {};
          s.docs.forEach(d => (SOC.fr[d.id] = d.data()));
          Object.entries(SOC.fr).forEach(([id, f]) => {
            if (!old[id] && f.st === 'req' && f.by !== u && SOC.ready)
              userGet(f.by).then(d => toast(trf('@{h} wants to be your friend', { h: d ? d.handle : '?' })));
          });
          SOC.ready = 1;
          socUpd();
        },
        () => {}
      )
  );
  SOC.unsub.push(
    D.collection('chats')
      .where('u', 'array-contains', u)
      .onSnapshot(
        s => {
          const old = SOC.chats;
          SOC.chats = {};
          s.docs.forEach(d => (SOC.chats[d.id] = d.data()));
          Object.entries(SOC.chats).forEach(([id, c]) => {
            const l = c.last;
            if (
              l &&
              l.from !== u &&
              (!old[id] || !old[id].last || old[id].last.at !== l.at) &&
              SOC.open !== id &&
              SOC.cready &&
              !l.sil
            )
              userGet(l.from).then(d => {
                toast((d ? d.name || '@' + d.handle : '') + ': ' + msgPrev(l));
                if (window.__fxReady && typeof sfx === 'function')
                  try {
                    sfx('pop');
                  } catch (e) {}
              });
          });
          SOC.cready = 1;
          socUpd();
        },
        () => {}
      )
  );
  SOC.unsub.push(
    D.collection('calls')
      .where('to', '==', u)
      .onSnapshot(
        s => {
          s.docs.forEach(d => {
            const c = d.data();
            if (c.st === 'ring' && Date.now() - (+c.at || 0) < 45000 && !CALL.id) callIncoming(d.id, c);
          });
        },
        () => {}
      )
  );
}
/* перестать следить (выход из аккаунта) */
function socStop() {
  SOC.unsub.forEach(f => {
    try {
      f();
    } catch (e) {}
  });
  SOC.unsub = [];
  SOC.fr = {};
  SOC.chats = {};
  SOC.uid = '';
  SOC.ready = 0;
  SOC.cready = 0;
  chatClose();
  socUpd();
}
setInterval(() => {
  if (!fbOn()) return;
  if (myUid() !== SOC.uid) {
    if (!myUid()) socStop();
    else if (FB) socStart();
    else
      fbInit()
        .then(() => socStart())
        .catch(() => {});
  }
}, 1500);
/* сколько непрочитанных */
function unreadN() {
  const u = myUid();
  return Object.values(SOC.chats).filter(c => c.last && c.last.from !== u && (+c.last.at || 0) > (+c['r_' + u] || 0)).length;
}
function reqN() {
  const u = myUid();
  return Object.values(SOC.fr).filter(f => f.st === 'req' && f.by !== u).length;
}
/* обновить счётчики и списки после новостей из облака. Ниже дополнена 3 раза, все места: node tools/where.js socUpd */
function socUpd() {
  const b = $('chb');
  if (b) {
    b.hidden = !myUid() || !fbOn();
    const n = unreadN() + reqN(),
      i = b.querySelector('.chbn');
    i.hidden = !n;
    i.textContent = n > 9 ? '9+' : n;
  }
  if (!$('chats').hidden) chatsDraw();
  if (!$('pub').hidden && pubD) frBtns();
}
/* отправить заявку в друзья */
async function frAdd(to) {
  const u = myUid();
  if (!u) {
    toast(tr('Sign in with Google or e-mail to add friends'));
    return;
  }
  if (to === u) return;
  const id = pairId(u, to),
    st = frState(to);
  try {
    if (window.__modReady && myMod().ban) {
      toast(tr('Your account is banned'));
      return;
    }
    if (st === 'in') {
      await FB.db.collection('fr').doc(id).update({ st: 'ok', at: Date.now() });
      toast(tr('You are friends now'));
    } else if (!st) {
      await FB.db
        .collection('fr')
        .doc(id)
        .set({ u: [u, to].sort(), st: 'req', by: u, at: Date.now() });
      toast(tr('Friend request sent'));
    }
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
/* убрать из друзей */
async function frDel(to, msg) {
  const u = myUid();
  if (!u) return;
  try {
    await FB.db.collection('fr').doc(pairId(u, to)).delete();
    if (msg) toast(tr(msg));
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
/* Кнопки дружбы в чужом профиле. Заблокированному вместо них — «Разблокировать» */
function frBtns() {
  const box = $('pubst'),
    u = myUid();
  if (!box || !pubD || pubUid === u) return;
  box.querySelector('.pfr')?.remove();
  box.querySelector('.pblk')?.remove();
  if (u && isBlk(pubUid)) {
    box.insertAdjacentHTML(
      'beforeend',
      `<div class="pblk"><small class="hint">${esc(tr('You blocked this person. They can’t write to you, call you or send friend requests.'))}</small><button class="tg" data-blk="off">${esc(tr('Unblock'))}</button></div>`
    );
    return;
  }
  const b = (k, name, icon, cls = 'tg') =>
      `<button class="${cls}" data-fr="${k}">${icon ? ico(icon) + ' ' : ''}${esc(tr(name))}</button>`,
    small = (k, name, icon) => `<button class="g" data-fr="${k}" aria-label="${esc(tr(name))}">${ico(icon)}</button>`;
  /* ok — друзья, out — мы отправили заявку, in — заявка пришла нам */
  const L = {
    ok: [b('msg', 'Message', 'chat', 'tg on'), b('call', 'Call', 'phone'), small('del', 'Remove from friends', 'userx')],
    out: [b('cancel', 'Request sent', 'check')],
    in: [b('add', 'Accept the request', 'userplus', 'tgbig'), b('no', 'Decline')]
  }[frState(pubUid)] || [b('add', 'Add friend', 'userplus')];
  if (u) L.push(small('more', 'More', 'more'));
  box.insertAdjacentHTML('beforeend', `<div class="pacts pfr">${L.join('')}</div>`);
}
$('pubb').addEventListener('click', e => {
  const b = e.target.closest('[data-fr]');
  if (!b) return;
  const k = b.dataset.fr,
    to = pubUid;
  if (k === 'add') frAdd(to);
  else if (k === 'cancel') frDel(to, 'Request canceled');
  else if (k === 'no') frDel(to, 'Request declined');
  else if (k === 'del') ask('Remove from friends?', () => frDel(to, 'Removed from friends'), 'Remove');
  else if (k === 'msg') {
    hideAnim($('pub'));
    chatsOpen(to);
  } else if (k === 'call') {
    hideAnim($('pub'));
    callStart(to);
  }
});

/* #чаты */
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="chats" hidden><div id="chsheet" role="dialog" aria-label="${esc(tr('Chats'))}"><div class="sh"><button class="g" id="chback" hidden aria-label="${esc(tr('Back'))}">${ico('back')}</button><h2 id="chtt">${esc(tr('Chats'))}</h2><button class="g" id="chcall" hidden aria-label="${esc(tr('Call'))}">${ico('phone')}</button><button class="g" id="chx" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div id="chb2"></div>
<div id="chsay" hidden><button class="g" id="chpic" aria-label="${esc(tr('Send a photo'))}">${ico('image')}</button><button class="g" id="chstk" aria-label="${esc(tr('Stickers'))}">${ico('smile')}</button><input id="chmsg" class="num txt" maxlength="1000" placeholder="${esc(tr('Message'))}" aria-label="${esc(tr('Message'))}" autocomplete="off"><button id="chsend" aria-label="${esc(tr('Send'))}">${ico('send')}</button><input type="file" id="chpf" accept="image/*" hidden></div></div></div>
<div id="callui" hidden role="dialog" aria-label="${esc(tr('Call'))}"><div class="clin"><div id="clav"></div><b id="clname"></b><small id="clst"></small><div class="clbtns"><button class="clb" id="clmute" aria-label="${esc(tr('Turn off my microphone'))}">${ico('mic')}</button><button class="clb end" id="clend" aria-label="${esc(tr('End the call'))}">${ico('phoneoff')}</button><button class="clb ok" id="clok" aria-label="${esc(tr('Answer'))}">${ico('phone')}</button></div></div></div>`
);
$('meb').insertAdjacentHTML(
  'beforebegin',
  `<button class="g" id="chb" hidden aria-label="${esc(tr('Chats'))}">${ico('chat')}<i class="chbn" hidden></i></button>`
);
$('chb').onclick = () => chatsOpen();
$('chx').onclick = () => {
  chatClose();
  hideAnim($('chats'));
};
$('chats').onclick = e => {
  if (e.target === $('chats')) {
    chatClose();
    hideAnim($('chats'));
  }
};
$('chback').onclick = () => {
  chatClose();
  chatsDraw();
};
$('chcall').onclick = () => {
  if (SOC.open) callStart(pairOther(SOC.open, myUid()));
};
/* короткая строка сообщения: для списка чатов, ответов и закладок */
function msgPrev(l) {
  let t;
  if (l.rv) t = tr('Round video message');
  else if (l.voice) t = tr('Voice message');
  else if (l.file) t = tr('File');
  else if (l.img) t = tr('Photo');
  else if (l.stk) t = tr('sticker');
  else if (l.call) t = tr(l.call === 'miss' ? 'Missed call' : 'Call');
  else t = splCut(l.text, 80);
  /* спойлер закрыт точками, у ссылки нет лишних скобок < > */
  return splMask(t).replace(/<(https?:\/\/[^\s>]+)>/g, '$1');
}
const hhmm = t => {
  const d = new Date(+t || 0);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString(document.documentElement.lang || undefined, { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short' });
};
/* открыть чаты: весь список или сразу чат с человеком */
function chatsOpen(to) {
  if (!myUid()) {
    toast(tr('Sign in with Google or e-mail to chat with friends'));
    return;
  }
  dmShow();
  if (FB && SOC.uid !== myUid()) socStart();
  showAnim($('chats'));
  if (to) chatOpen(pairId(myUid(), to));
  else chatClose();
  chatsDraw();
  dmView();
}
/* Список чатов. Все шаги по порядку */
async function chatsDraw() {
  await chatsDrawMain();
  /* папки чатов */
  try {
    chfApply();
  } catch (e) {}
  /* метка, если вас упомянули */
  chatsMentions();
}
/* основа: список чатов */
async function chatsDrawMain() {
  const u = myUid(),
    box = $('chls');
  if (!SOC.open) dmIdle();
  const reqs = Object.entries(SOC.fr).filter(([, f]) => f.st === 'req' && f.by !== u),
    out = Object.entries(SOC.fr).filter(([, f]) => f.st === 'req' && f.by === u),
    fr = Object.entries(SOC.fr).filter(([, f]) => f.st === 'ok');
  const chats = Object.entries(SOC.chats)
    .filter(([id]) => SOC.fr[id] && SOC.fr[id].st === 'ok')
    .sort((x, y) => (+(y[1].last || {}).at || 0) - (+(x[1].last || {}).at || 0));
  const tabs = `<div class="rb chtabs">${[
    ['chats', 'Chats', unreadN()],
    ['friends', 'Friends', 0],
    ['req', 'Requests', reqs.length]
  ]
    .map(
      ([k, n, c]) =>
        `<button class="tg${SOC.tab === k ? ' on' : ''}" data-cht="${k}">${esc(tr(n))}${c ? ` <i class="cnt">${c}</i>` : ''}</button>`
    )
    .join('')}</div>`;
  const ids = new Set([...reqs, ...out, ...fr].map(([id]) => pairOther(id, u)));
  const ud = {};
  await Promise.all(
    [...ids].map(async x => {
      ud[x] = await userGet(x);
    })
  );
  if ($('chats').hidden) return;
  const who = (x, sub, btns, attr) => {
    const d = ud[x] || { handle: '?', name: tr('Deleted profile') };
    return `<div class="chrow"${attr || ''}>${avHtml({ name: d.name || d.handle, col: d.col, av: d.av }, 50)}<span class="chi"><b>${esc(d.name || d.handle)}${MOD[x] ? ' ' + withTag(d, false, () => modTags(MOD[x])) : ''}</b><small>${sub}</small></span>${btns || ''}</div>`;
  };
  let h = '';
  if (SOC.tab === 'chats')
    h = chats.length
      ? chats
          .map(([id, c]) => {
            const x = pairOther(id, u),
              l = c.last || {},
              un = l.from !== u && (+l.at || 0) > (+c['r_' + u] || 0);
            return who(
              x,
              `${l.from === u ? esc(tr('You')) + ': ' : ''}${esc(msgPrev(l))} · ${hhmm(l.at)}`,
              un ? '<i class="undot"></i>' : '',
              ` data-chopen="${esc(id)}" role="button" tabindex="0"${un ? ' data-un="1"' : ''}`
            );
          })
          .join('')
      : `<p class="hint chemp">${ico('chat')}<br>${esc(tr(fr.length ? 'No messages yet. Open a friend and say hi!' : 'Add friends to chat with them: find people in the search with @ and press “Add friend”.'))}</p>`;
  else if (SOC.tab === 'friends')
    h = fr.length
      ? fr
          .map(([id]) => {
            const x = pairOther(id, u),
              d = ud[x] || {};
            return who(
              x,
              '@' + esc(d.handle || '?'),
              `<button class="g" data-chm="${x}" aria-label="${esc(tr('Message'))}">${ico('chat')}</button><button class="g" data-chc="${x}" aria-label="${esc(tr('Call'))}">${ico('phone')}</button>`,
              ` data-chp="${x}"`
            );
          })
          .join('')
      : `<p class="hint chemp">${ico('users')}<br>${esc(tr('No friends yet. Find people in the search with @ and press “Add friend”.'))}</p>`;
  else
    h =
      (reqs.length
        ? reqs
            .map(([id]) => {
              const x = pairOther(id, u),
                d = ud[x] || {};
              return who(
                x,
                '@' + esc(d.handle || '?') + ' · ' + esc(tr('wants to be your friend')),
                `<button class="tg on" data-chy="${x}">${esc(tr('Accept'))}</button><button class="g" data-chn="${x}" aria-label="${esc(tr('Decline'))}">${ico('x')}</button>`,
                ` data-chp="${x}"`
              );
            })
            .join('')
        : `<p class="hint chemp">${esc(tr('No new requests.'))}</p>`) +
      (out.length
        ? `<h3 class="shh">${esc(tr('Sent'))}</h3>` +
          out
            .map(([id]) => {
              const x = pairOther(id, u),
                d = ud[x] || {};
              return who(
                x,
                '@' + esc(d.handle || '?'),
                `<button class="g" data-chn="${x}" aria-label="${esc(tr('Cancel'))}">${ico('x')}</button>`,
                ` data-chp="${x}"`
              );
            })
            .join('')
        : '');
  {
    const H = tabs + `<div class="chlist">${h}</div>`;
    if (box._h !== H) {
      box._h = H;
      box.innerHTML = H;
    }
  }
  dmMark();
}
$('chats').addEventListener('click', e => {
  const t = e.target,
    g = s => t.closest(s);
  let b;
  if (g('.sh')) return;
  if ((b = g('[data-cht]'))) {
    SOC.tab = b.dataset.cht;
    chatsDraw();
  } else if ((b = g('[data-chm]'))) chatOpen(pairId(myUid(), b.dataset.chm));
  else if ((b = g('[data-chc]'))) callStart(b.dataset.chc);
  else if ((b = g('[data-chy]'))) frAdd(b.dataset.chy);
  else if ((b = g('[data-chn]'))) frDel(b.dataset.chn, 'Request declined');
  else if ((b = g('[data-chopen]'))) chatOpen(b.dataset.chopen);
  else if ((b = g('[data-chp]'))) pubOpen(b.dataset.chp);
  else if ((b = g('[data-msgdel]'))) msgDel(b.dataset.msgdel);
  else if ((b = g('.chimg img'))) {
    const v = document.createElement('div');
    v.className = 'imgv';
    v.innerHTML = `<img src="${b.src}" alt="">`;
    v.onclick = () => v.remove();
    document.body.appendChild(v);
  }
});
/* Открыть личный чат. Все шаги по порядку */
async function chatOpen(id) {
  /* показать окно сообщений */
  chatOpenView(id);
  await chatOpenMain(id);
  /* сообщения из памяти, шапка, «печатает…» */
  chatOpenDone(id);
}
/* основа: открыть личный чат */
async function chatOpenMain(id) {
  const u = myUid(),
    x = pairOther(id, u);
  chatClose();
  SOC.open = id;
  if (!SOC.fr[id] || SOC.fr[id].st !== 'ok') {
    SOC.open = '';
    toast(tr('You can only chat with friends'));
    chatsDraw();
    return;
  }
  const d = (await userGet(x)) || {};
  if (SOC.open !== id) return;
  $('chtt').innerHTML =
    `<span class="chtop" data-chp="${x}">${avHtml({ name: d.name || d.handle, col: d.col, av: d.av }, 28)} <span>${esc(d.name || d.handle || '?')}</span></span>`;
  $('chback').hidden = false;
  $('chcall').hidden = false;
  $('chsay').hidden = false;
  $('chb2').innerHTML = '<div class="chmsgs" id="chm" role="log"><div class="tgwait"><span class="spin"></span></div></div>';
  SOC.msgs = [];
  SOC.mUnsub = FB.db
    .collection('chats')
    .doc(id)
    .collection('m')
    .orderBy('at', 'desc')
    .limit((SOC.lim = 80))
    .onSnapshot(
      { includeMetadataChanges: true },
      s => {
        if (SOC.open !== id) return;
        SOC.more = s.size >= SOC.lim;
        SOC.msgs = s.docs.map(d => ({ id: d.id, ...d.data(), _p: d.metadata && d.metadata.hasPendingWrites })).reverse();
        msgsDraw();
        chatRead(id);
      },
      () => {
        if (SOC.open === id)
          $('chm').innerHTML = `<p class="hint">${esc(tr('Couldn’t reach Google. Check the internet and try again.'))}</p>`;
      }
    );
  setTimeout(() => {
    if (matchMedia('(pointer:fine)').matches) $('chmsg').focus();
  }, 50);
}
$('chtt').onclick = e => {
  const b = e.target.closest('[data-chp]');
  if (b) pubOpen(b.dataset.chp);
};
/* Закрыть личный чат. Все шаги по порядку */
function chatClose() {
  /* убрать поиск */
  chatCloseSearch();
  /* забыть начатый ответ */
  chatCloseReply();
  /* остановить запись и голосовое */
  chatCloseMedia();
  chatCloseMain();
}
/* основа: закрыть личный чат */
function chatCloseMain() {
  if (SOC.mUnsub) {
    try {
      SOC.mUnsub();
    } catch (e) {}
    SOC.mUnsub = null;
  }
  SOC.open = '';
  const s = $('chsay');
  if (s) s.hidden = true;
}
/* Отметить чат прочитанным. Все шаги по порядку */
function chatRead(id) {
  /* только если чат правда на экране */
  if (document.hidden || $('chats').hidden) return;
  chatReadMain(id);
}
/* основа: отметить чат прочитанным */
function chatReadMain(id) {
  const u = myUid(),
    c = SOC.chats[id];
  if (!c || !c.last || c.last.from === u || (+c['r_' + u] || 0) >= (+c.last.at || 0)) return;
  const rv = Math.max(Date.now(), +c.last.at || 0);
  c['r_' + u] = rv;
  FB.db
    .collection('chats')
    .doc(id)
    .update({ ['r_' + u]: rv, ['d_' + u]: rv })
    .catch(() => {});
  socUpd();
}
/* Сообщения личного чата. Все шаги по порядку */
function msgsDraw() {
  /* запомнить место в ленте, чтобы она не прыгнула */
  const { b0, an } = msgsPlace();
  msgsDrawMain();
  /* голосовые сообщения и файлы */
  msgsFiles();
  /* галочки «доставлено» и «прочитано» */
  ckDraw();
  /* карточки треков */
  msgsTracks();
  /* опросы, списки дел и новости */
  msgsPolls();
  /* ответы, реакции, пометка «изменено», возврат на место */
  msgsDetails(b0, an);
  /* круглые видео */
  msgsRound();
  /* наклейки серверов */
  msgsStickers();
  /* GIF */
  msgsGifs();
  /* спойлеры */
  msgsSpoilers();
  /* ссылки и их карточки */
  msgsLinks();
  /* кнопка поиска видна только в открытом чате */
  msgsSearchBtn();
  /* новое сообщение плавно въезжает */
  smIn($('chm'), SOC.open, SOC.msgs, x => x.dataset && x.dataset.mid);
  /* подсветка @ника */
  msgsMentions();
}
/* основа: сообщения личного чата */
function msgsDrawMain() {
  const box = $('chm');
  if (!box) return;
  const u = myUid(),
    near = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  let day = '';
  chPut(
    box,
    near,
    SOC.msgs.length
      ? SOC.msgs.map(m => {
          const mine = m.from === u,
            d = new Date(+m.at || 0).toDateString(),
            sep =
              d !== day
                ? `<div class="chday">${esc(new Date(+m.at || 0).toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long' }))}</div>`
                : '';
          day = d;
          const body =
            m.img && /^data:image\/(jpeg|png|webp);base64,/.test(m.img)
              ? `<span class="chimg"><img src="${m.img}" alt="${esc(tr('Photo'))}" loading="lazy"></span>`
              : m.stk && STKR[m.stk]
                ? `<span class="chstk">${STKR[m.stk]}</span>`
                : m.call
                  ? `<span class="chcall">${ico(m.call === 'miss' ? 'phoneoff' : 'phone')} ${esc(m.call === 'miss' ? tr('Missed call') : trf('Call, {t}', { t: fmt(+m.call || 0) }))}</span>`
                  : `<span class="chtx">${esc(m.text || '')}</span>`;
          return `${sep}<div class="chm${mine ? ' me' : ''}${m.stk || m.img ? ' bare' : ''}" data-mid="${esc(m.id)}">${body}<small>${hmOnly(m.at)}${mine ? ` <button class="g mdel" data-msgdel="${esc(m.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button>` : ''}</small></div>`;
        })
      : null
  );
}
/* Отправить личное сообщение. o — что внутри (текст, картинка, файл, карточка), mid — готовый номер, если это файл из кусков */
async function msgSend(o, mid) {
  /* идёт правка: меняем старое сообщение, а не шлём новое */
  if (DRE.ed && typeof o.text === 'string' && Object.keys(o).length === 1) {
    const m = DRE.ed;
    dmReSet(null);
    return dmEdit(m, o.text);
  }
  /* тихая отправка */
  if (SIL) o = { ...o, sil: true };
  /* ответ на сообщение */
  if (DRE.re && !o.call && SOC.open) {
    o = { ...o, re: { i: DRE.re.id, f: DRE.re.from, t: dmPrev(DRE.re).slice(0, 90) } };
    DRE.re = null;
    dmBar();
  }
  const id = SOC.open,
    u = myUid();
  if (!id || !u) return;
  if (window.__modReady && myMod().ban) {
    toast(tr('Your account is banned'));
    return;
  }
  /* видео ждёт свой первый кадр, остальное уходит сразу */
  if (cxNeedTh(o)) o = await cxWithTh(o);
  const to = pairOther(id, u),
    at = Date.now();
  try {
    const chat = FB.db.collection('chats').doc(id),
      b = FB.db.batch();
    b.set(chat, { u: [u, to].sort(), last: msgLast(o, u, at, mid), at, ['r_' + u]: at }, { merge: true });
    b.set(chat.collection('m').doc(mid || at.toString(36) + Math.random().toString(36).slice(2, 6)), { from: u, at, ...o });
    await b.commit();
  } catch (e) {
    toast(tr('Not sent. You can only write to friends.'));
    return false;
  }
  /* уведомление на телефон друга; о звонке он узнаёт иначе */
  if (!o.call) pushTo(to);
  return true;
}
/* последнее сообщение для списка чатов: коротко, без самих картинок и файлов */
function msgLast(o, u, at, mid) {
  const l = { from: u, at, text: '' };
  if (o.sil) l.sil = 1;
  if (mid) {
    l.file = 1;
    if (o.file && o.file.rv) l.rv = 1;
    return l;
  }
  if (o.text) l.text = splCut(o.text, 80);
  if (o.img) l.img = 1;
  if (o.stk) l.stk = o.stk;
  if (o.call) l.call = o.call;
  if (o.voice) l.voice = 1;
  return l;
}
/* Удалить своё сообщение. Минуту его можно вернуть (Ctrl+Z или кнопка «Вернуть»), поэтому куски файла стираются не сразу */
async function msgDel(mid) {
  const id = SOC.open;
  if (!id) return;
  const chat = FB.db.collection('chats').doc(id),
    r = chat.collection('m').doc(mid),
    d = await undDoc(r);
  try {
    await r.delete();
  } catch (e) {
    toast(tr('Not allowed.'));
    return;
  }
  const n = d && d.file && !d.file.trk ? +d.file.parts || 0 : 0,
    clean = () => {
      for (let i = 0; i < n; i++)
        chat
          .collection('f')
          .doc(d.file.mid + '_' + i)
          .delete()
          .catch(() => {});
    };
  if (!d || d.from !== myUid()) {
    clean();
    return;
  }
  let tm = 0;
  const x = undAdd(async () => {
    clearTimeout(tm);
    await r.set(d);
  });
  if (n)
    tm = setTimeout(() => {
      undDrop(x);
      clean();
    }, 60000);
}
/* отправить то, что в поле ввода. Не ушло — текст возвращается в поле */
async function chatSay() {
  const i = $('chmsg'),
    v = (i.value || '').trim().slice(0, 1000);
  if (v) {
    i.value = '';
    if (!(await msgSend({ text: v }))) i.value = v;
  }
  micSwap();
}
$('chsend').onclick = chatSay;
$('chmsg').onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatSay();
  }
};
$('chstk').onclick = () => stkPick($('chstk'), k => msgSend({ stk: k }));
$('chpic').onclick = () => $('chpf').click();
$('chpf').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const img = await imgShrink(f, 1280, 560000);
  if (!img) {
    toast(tr('This picture can’t be sent'));
    return;
  }
  msgSend({ img });
};
/* уменьшить картинку, чтобы она влезла в одну запись облака */
function imgShrink(f, max, limit) {
  return new Promise(res => {
    const u = URL.createObjectURL(f),
      im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(u);
      let w = im.naturalWidth,
        h = im.naturalHeight,
        k = Math.min(1, max / Math.max(w, h));
      const c = document.createElement('canvas');
      let q = 0.8,
        out = '';
      for (let i = 0; i < 7; i++) {
        c.width = Math.max(1, Math.round(w * k));
        c.height = Math.max(1, Math.round(h * k));
        const x = c.getContext('2d');
        x.fillStyle = '#000';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length <= limit) break;
        q = Math.max(0.45, q - 0.1);
        k *= 0.8;
      }
      res(out.length <= limit ? out : null);
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      res(null);
    };
    im.src = u;
  });
}

/* #звонки (голос, один на один); облако только передаёт данные для соединения */
const CALL = {
  id: '',
  pc: null,
  st: '',
  peer: '',
  stream: null,
  unsub: [],
  t0: 0,
  tm: 0,
  dir: '',
  seen: new Set(),
  ring: null,
  mute: false,
  el: null
};
function ringOn(kind) {
  ringOff();
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    let n = 0;
    const beep = () => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = kind === 'in' ? (n++ % 2 ? 660 : 880) : 440;
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.45);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 0.5);
    };
    beep();
    CALL.ring = { ac, iv: setInterval(beep, kind === 'in' ? 900 : 2200) };
  } catch (e) {}
}
function ringOff() {
  if (CALL.ring) {
    clearInterval(CALL.ring.iv);
    try {
      CALL.ring.ac.close();
    } catch (e) {}
    CALL.ring = null;
  }
}
/* ответить на звонок. Ниже дополнена 2 раза, все места: node tools/where.js callAnswer */
async function callAnswer() {
  if (CALL.dir !== 'in' || !CALL.id) return;
  ringOff();
  callSt('conn');
  if (!(await callMic())) {
    callDecline();
    return;
  }
  const pc = callPc(),
    ref = FB.db.collection('calls').doc(CALL.id);
  try {
    await pc.setRemoteDescription(CALL.offer);
    (pc._q || []).splice(0).forEach(x => pc.addIceCandidate(x).catch(() => {}));
    await pc.setLocalDescription(await pc.createAnswer());
    await ref.update({ st: 'ok', answer: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
  } catch (e) {
    toast(tr('The call could not connect. Some networks block direct connections.'));
    callEnd();
  }
}
$('clok').onclick = callAnswer;
$('clend').onclick = () => {
  if (CALL.dir === 'in' && CALL.st === 'in') callDecline();
  else callEnd();
};
$('clmute').onclick = () => {
  CALL.mute = !CALL.mute;
  if (CALL.stream) CALL.stream.getAudioTracks().forEach(t => (t.enabled = !CALL.mute));
  callSt(CALL.st);
};

/* #свой фон: собрать самому или скачать у других */
const CBK = {
  grad: 'Gradient',
  orbs: 'Glowing orbs',
  stars: 'Stars',
  waves: 'Waves',
  grid: 'Neon grid',
  bubbles: 'Bubbles',
  rings: 'Rings',
  image: 'Picture'
};
const CBDEF = { k: 'orbs', c: ['#8b5cf6', '#ec4899', '#06b6d4'], sp: 5, dn: 5, img: '' };
let CB = { ...CBDEF };
try {
  const o = JSON.parse(localStorage.getItem('voxelify-cbg') || 'null');
  if (o) CB = cbClean(o);
} catch (e) {}
function cbClean(o) {
  o = o || {};
  const hx = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : null);
  return {
    k: CBK[o.k] ? o.k : 'orbs',
    c: [0, 1, 2].map(i => hx((o.c || [])[i]) || CBDEF.c[i]),
    sp: Math.max(1, Math.min(10, +o.sp || 5)),
    dn: Math.max(1, Math.min(10, +o.dn || 5)),
    img: typeof o.img === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(o.img) ? o.img : '',
    name: String(o.name || '').slice(0, 40)
  };
}
function cbSave() {
  try {
    localStorage.setItem('voxelify-cbg', JSON.stringify(CB));
  } catch (e) {
    toast(tr('Not enough space on the device'));
  }
}
const cbRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* один кадр фона в момент t (для живого фона, предпросмотра в редакторе и миниатюр) */
/* ниже дополнена 4 раза, все места: node tools/where.js cbDraw */
function cbDraw(x, W, H, t, s, st) {
  const [c1, c2, c3] = s.c,
    sp = s.sp / 5,
    dn = s.dn,
    R = k => {
      const v = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
  const rgba = (h, a) => {
    const [r, g, b] = cbRgb(h);
    return `rgba(${r},${g},${b},${a})`;
  };
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, rgba(c1, 1));
  bg.addColorStop(1, '#05010c');
  if (s.k === 'image' && st && st.img && st.img.complete && st.img.naturalWidth) {
    const im = st.img,
      z = 1.08 + 0.06 * Math.sin(t * 0.05 * sp),
      k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z,
      w = im.naturalWidth * k,
      h = im.naturalHeight * k;
    x.drawImage(im, (W - w) / 2 + Math.sin(t * 0.03 * sp) * W * 0.02, (H - h) / 2 + Math.cos(t * 0.04 * sp) * H * 0.02, w, h);
    for (let i = 0; i < dn * 6; i++) {
      const px = (R(i) * W + t * 8 * sp * (R(i + 9) - 0.3)) % W,
        py = (R(i + 3) * H - t * 12 * sp * (0.3 + R(i + 5))) % H;
      x.fillStyle = rgba([c1, c2, c3][i % 3], 0.35 + 0.3 * Math.sin(t * 2 + i));
      x.beginPath();
      x.arc((px + W) % W, (py + H) % H, 1 + R(i + 7) * 2 * (W / 600), 0, 7);
      x.fill();
    }
    return;
  }
  if (s.k === 'grad') {
    const a = t * 0.15 * sp,
      g = x.createLinearGradient(
        W / 2 + Math.cos(a) * W,
        H / 2 + Math.sin(a) * H,
        W / 2 - Math.cos(a) * W,
        H / 2 - Math.sin(a) * H
      );
    g.addColorStop(0, c1);
    g.addColorStop(0.5, c2);
    g.addColorStop(1, c3);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.5 + 0.4 * Math.sin(t * 0.1 * sp + i * 2.1)),
        cy = H * (0.5 + 0.4 * Math.cos(t * 0.13 * sp + i * 1.7)),
        r = Math.max(W, H) * (0.25 + dn * 0.03),
        q = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      q.addColorStop(0, rgba([c3, c1, c2][i], 0.45));
      q.addColorStop(1, rgba([c3, c1, c2][i], 0));
      x.fillStyle = q;
      x.fillRect(0, 0, W, H);
    }
    return;
  }
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(5,1,12,.55)';
  x.fillRect(0, 0, W, H);
  const m = Math.min(W, H);
  if (s.k === 'orbs') {
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < dn + 2; i++) {
      const cx = W * (0.5 + 0.45 * Math.sin(t * 0.07 * sp * (1 + R(i)) + i * 9)),
        cy = H * (0.5 + 0.45 * Math.cos(t * 0.06 * sp * (1 + R(i + 4)) + i * 5)),
        r = m * (0.12 + R(i + 2) * 0.25),
        q = x.createRadialGradient(cx, cy, 0, cx, cy, r),
        col = [c1, c2, c3][i % 3];
      q.addColorStop(0, rgba(col, 0.75));
      q.addColorStop(0.4, rgba(col, 0.25));
      q.addColorStop(1, rgba(col, 0));
      x.fillStyle = q;
      x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    x.globalCompositeOperation = 'source-over';
  } else if (s.k === 'stars') {
    for (let i = 0; i < dn * 40; i++) {
      const z = 0.2 + R(i) * 0.8,
        px = (R(i + 1) * W + t * 6 * sp * z) % W,
        py = R(i + 2) * H,
        tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + R(i + 3) * 3) + i));
      x.fillStyle = rgba([c2, c3, '#ffffff'][i % 3], tw * z);
      x.fillRect(px, py, Math.max(1, (z * m) / 300), Math.max(1, (z * m) / 300));
    }
    const q = x.createRadialGradient(W * 0.7, H * 0.3, 0, W * 0.7, H * 0.3, m * 0.7);
    q.addColorStop(0, rgba(c1, 0.3));
    q.addColorStop(1, rgba(c1, 0));
    x.fillStyle = q;
    x.fillRect(0, 0, W, H);
  } else if (s.k === 'waves') {
    for (let l = 0; l < 3 + Math.round(dn / 3); l++) {
      const col = [c1, c2, c3][l % 3],
        yb = H * (0.45 + l * 0.12),
        amp = H * (0.04 + 0.02 * l);
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= W; i += Math.max(2, W / 160))
        x.lineTo(
          i,
          yb +
            Math.sin((i / W) * (4 + l) + t * 0.6 * sp * (1 + l * 0.3)) * amp +
            Math.sin((i / W) * 11 - t * 0.4 * sp) * amp * 0.3
        );
      x.lineTo(W, H);
      x.closePath();
      x.fillStyle = rgba(col, 0.28);
      x.fill();
      x.strokeStyle = rgba(col, 0.8);
      x.lineWidth = Math.max(1, m / 400);
      x.stroke();
    }
  } else if (s.k === 'grid') {
    const hz = H * 0.45,
      q = x.createLinearGradient(0, 0, 0, hz);
    q.addColorStop(0, 'rgba(0,0,0,0)');
    q.addColorStop(1, rgba(c2, 0.35));
    x.fillStyle = q;
    x.fillRect(0, 0, W, hz);
    const sr = m * 0.18;
    const sg = x.createLinearGradient(0, hz - sr * 2, 0, hz);
    sg.addColorStop(0, c3);
    sg.addColorStop(1, c2);
    x.fillStyle = sg;
    x.beginPath();
    x.arc(W / 2, hz, sr, Math.PI, 0);
    x.fill();
    x.strokeStyle = rgba(c1, 0.85);
    x.lineWidth = Math.max(1, m / 500);
    const n = 6 + dn,
      off = (t * 0.5 * sp) % 1;
    for (let i = 0; i < n; i++) {
      const z = (i + off) / n,
        y = hz + (H - hz) * z * z;
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
    }
    for (let i = -n; i <= n; i++) {
      x.beginPath();
      x.moveTo(W / 2 + i * W * 0.02, hz);
      x.lineTo(W / 2 + i * W * 0.18, H);
      x.stroke();
    }
  } else if (s.k === 'bubbles') {
    for (let i = 0; i < dn * 7; i++) {
      const r = m * (0.01 + R(i) * 0.04),
        px = R(i + 1) * W + Math.sin(t * sp + i) * r,
        py = H + r - ((t * 20 * sp * (0.4 + R(i + 2)) + R(i + 3) * H * 1.5) % (H + r * 2)),
        col = [c1, c2, c3][i % 3];
      x.strokeStyle = rgba(col, 0.7);
      x.lineWidth = Math.max(1, m / 600);
      x.beginPath();
      x.arc(px, py, r, 0, 7);
      x.stroke();
      x.fillStyle = rgba(col, 0.12);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,.5)';
      x.beginPath();
      x.arc(px - r * 0.35, py - r * 0.35, r * 0.18, 0, 7);
      x.fill();
    }
  } else if (s.k === 'rings') {
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < dn + 3; i++) {
      const ph = (t * 0.12 * sp + i / (dn + 3)) % 1,
        r = ph * Math.max(W, H) * 0.8,
        col = [c1, c2, c3][i % 3];
      x.strokeStyle = rgba(col, (1 - ph) * 0.8);
      x.lineWidth = Math.max(1, m / 150) * (1 - ph) + 1;
      x.beginPath();
      x.arc(W / 2, H / 2, r, 0, 7);
      x.stroke();
    }
    x.globalCompositeOperation = 'source-over';
  }
}
function cbImgOf(s) {
  if (s.k !== 'image' || !s.img) return null;
  const im = new Image();
  im.src = s.img;
  return im;
}
/* живой фон */
function cbStart() {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  $('bgl').appendChild(c);
  const st = { img: cbImgOf(CB) };
  let W, H;
  const k = CB.k === 'image' ? 1.5 : 2;
  tplRz = () => {
    W = c.width = Math.max(160, Math.round(innerWidth / k));
    H = c.height = Math.max(90, Math.round(innerHeight / k));
  };
  tplRz();
  addEventListener('resize', tplRz);
  const t0 = performance.now();
  let lf = 0;
  const loop = () => {
    const nw = performance.now();
    if (nw - lf >= 30) {
      lf = nw;
      cbDraw(x, W, H, (nw - t0) / 1000, CB, st);
    }
    if (!SAVER && !matchMedia('(prefers-reduced-motion:reduce)').matches) tplRaf = requestAnimationFrame(loop);
    else tplRaf = 0;
  };
  if (st.img && !st.img.complete)
    st.img.onload = () => {
      if (!tplRaf) loop();
    };
  try {
    loop();
  } catch (e) {
    console.warn('background', e);
  }
}
BGT.push('custom');
const bgRender36 = bgRender;
bgRender = function () {
  if (cfg.bgtpl === 'custom' && !(cfg.bgon && bgUrl)) {
    const want = 'custom|' + JSON.stringify([CB.k, CB.c, CB.sp, CB.dn, CB.img.length]);
    if (want === bgShown) return;
    bgShown = want;
    tplStop();
    $('bgl').innerHTML = '';
    cbStart();
    return;
  }
  bgRender36();
};
const syncLook36 = syncLook;
syncLook = function () {
  syncLook36();
  if (cfg.bgtpl === 'custom') $('fvfld').hidden = true;
};
/* редактор */
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="cbg" hidden><div id="cbsheet" role="dialog" aria-label="${esc(tr('Your own background'))}"><div class="sh"><h2>${esc(tr('Your own background'))}</h2><button class="g" id="cbx" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="rb chtabs" id="cbtabs"><button class="tg on" data-cbt="ed">${esc(tr('Create'))}</button><button class="tg" data-cbt="gal">${esc(tr('Gallery'))}</button></div><div id="cbb"></div></div></div>`
);
let cbTab = 'ed',
  cbEd = { ...CB },
  cbPrevRaf = 0,
  cbGal = [],
  cbSort = 'top';
/* окно «Собрать фон» */
function cbOpen() {
  cbEd = cbClean(CB);
  showAnim($('cbg'));
  cbTabSet('ed');
}
function cbTabSet(t) {
  cbTab = t;
  [...$('cbtabs').children].forEach(b => b.classList.toggle('on', b.dataset.cbt === t));
  cancelAnimationFrame(cbPrevRaf);
  t === 'ed' ? cbEdDraw() : cbGalDraw();
}
/* настройки собранного фона. Ниже дополнена 2 раза, все места: node tools/where.js cbEdDraw */
function cbEdDraw() {
  const s = cbEd;
  $('cbb').innerHTML = `<canvas id="cbpv" width="480" height="270" aria-label="${esc(tr('Preview'))}"></canvas>
 <div class="fld"><span>${esc(tr('Kind'))}</span><div class="rb wrap">${Object.entries(CBK)
   .map(([k, n]) => `<button class="tg${s.k === k ? ' on' : ''}" data-cbk="${k}">${esc(tr(n))}</button>`)
   .join('')}</div></div>
 ${s.k === 'image' ? `<div class="fld"><span>${esc(tr('Picture'))}</span><div class="rb"><button class="tg" id="cbpick">${ico('image')} ${esc(tr(s.img ? 'Change the picture' : 'Choose a picture'))}</button></div><input type="file" id="cbf" accept="image/*" hidden><small class="hint">${esc(tr('It slowly floats and sparkles. Colors tint the sparkles.'))}</small></div>` : ''}
 <div class="fld"><span>${esc(tr('Colors'))}</span><div class="rb">${s.c.map((c, i) => `<label class="cbcol" style="--c:${c}"><input type="color" value="${c}" data-cbc="${i}" aria-label="${esc(tr('Color'))} ${i + 1}"></label>`).join('')}<button class="tg" id="cbrnd">${ico('shuffle')} ${esc(tr('Random'))}</button></div></div>
 <label class="fld"><span>${esc(tr('Speed'))}</span><input type="range" min="1" max="10" value="${s.sp}" id="cbsp"></label>
 <label class="fld"><span>${esc(tr('Amount'))}</span><input type="range" min="1" max="10" value="${s.dn}" id="cbdn"></label>
 <label class="fld"><span>${esc(tr('Name'))}</span><input type="text" id="cbname" class="num txt" maxlength="40" value="${esc(s.name || '')}" placeholder="${esc(tr('For example: Night drive'))}" autocomplete="off"></label>
 <div class="set-actions"><button class="cancel" id="cbpub">${ico('upload')} ${esc(tr('Share in the gallery'))}</button><button id="cbapply">${esc(tr('Set as background'))}</button></div>`;
  const cv = $('cbpv'),
    x = cv.getContext('2d'),
    st = { img: cbImgOf(s) },
    t0 = performance.now();
  const f = () => {
    cbDraw(x, cv.width, cv.height, (performance.now() - t0) / 1000, cbEd, st);
    if (!$('cbg').hidden && cbTab === 'ed') cbPrevRaf = requestAnimationFrame(f);
  };
  f();
}
$('cbb').addEventListener('click', e => {
  const t = e.target,
    g = s => t.closest(s);
  let b;
  if ((b = g('[data-cbk]'))) {
    cbEd.k = b.dataset.cbk;
    cancelAnimationFrame(cbPrevRaf);
    cbEdDraw();
  } else if (g('#cbpick')) $('cbf').click();
  else if (g('#cbrnd')) {
    const h = Math.random() * 360;
    cbEd.c = [0, 120 + Math.random() * 60, 220 + Math.random() * 60].map(d => {
      const [r, g2, b2] = h2r(h + d, 80, 55);
      return '#' + [r, g2, b2].map(v => v.toString(16).padStart(2, '0')).join('');
    });
    cancelAnimationFrame(cbPrevRaf);
    cbEdDraw();
  } else if (g('#cbapply')) {
    CB = cbClean(cbEd);
    cbSave();
    cfg.bgtpl = 'custom';
    persist();
    bgShown = '';
    applyLook();
    if (typeof syncUI === 'function')
      try {
        syncUI();
      } catch (e) {}
    toast(tr('Background set'));
  } else if (g('#cbpub')) cbPublish();
  else if ((b = g('[data-cbs]'))) {
    cbSort = b.dataset.cbs;
    cbGalDraw();
  } else if ((b = g('[data-cbuse]'))) cbUse(b.dataset.cbuse);
  else if ((b = g('[data-cbdel]'))) ask('Delete this background from the gallery?', () => cbDel(b.dataset.cbdel));
  else if ((b = g('[data-cbu]'))) pubOpen(b.dataset.cbu);
});
$('cbb').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.cbc !== undefined) {
    cbEd.c[+t.dataset.cbc] = t.value;
    t.parentNode.style.setProperty('--c', t.value);
  } else if (t.id === 'cbsp') cbEd.sp = +t.value;
  else if (t.id === 'cbdn') cbEd.dn = +t.value;
  else if (t.id === 'cbname') cbEd.name = t.value.slice(0, 40);
});
$('cbb').addEventListener('change', async e => {
  if (e.target.id !== 'cbf') return;
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const img = await imgShrink(f, 1600, 700000);
  if (!img) {
    toast(tr('This picture can’t be used'));
    return;
  }
  cbEd.img = img;
  cancelAnimationFrame(cbPrevRaf);
  cbEdDraw();
});
$('cbtabs').onclick = e => {
  const b = e.target.closest('[data-cbt]');
  if (b) cbTabSet(b.dataset.cbt);
};
$('cbx').onclick = () => {
  cancelAnimationFrame(cbPrevRaf);
  hideAnim($('cbg'));
};
$('cbg').onclick = e => {
  if (e.target === $('cbg')) {
    cancelAnimationFrame(cbPrevRaf);
    hideAnim($('cbg'));
  }
};
/* поделиться фоном с другими. Ниже дополнена 4 раза, все места: node tools/where.js cbPublish */
async function cbPublish() {
  const u = myUid(),
    me = accCur();
  if (!u) {
    toast(tr('Sign in with Google or e-mail to share backgrounds'));
    return;
  }
  const s = cbClean(cbEd);
  if (!s.name.trim()) {
    toast(tr('Give the background a name'));
    $('cbname').focus();
    return;
  }
  if (s.k === 'image' && !s.img) {
    toast(tr('Choose a picture first'));
    return;
  }
  if (s.img.length > 700000) {
    toast(tr('The picture is too big to share'));
    return;
  }
  try {
    if (window.__modReady && myMod().ban) {
      toast(tr('Your account is banned'));
      return;
    }
    const mine = (await FB.db.collection('bgs').where('uid', '==', u).limit(25).get()).docs.length;
    if (mine >= 20) {
      toast(tr('You can share up to 20 backgrounds. Delete an old one first.'));
      return;
    }
    await FB.db.collection('bgs').add({
      uid: u,
      handle: me.handle,
      name: s.name.trim(),
      k: s.k,
      c: s.c,
      sp: s.sp,
      dn: s.dn,
      img: s.k === 'image' ? s.img : '',
      dls: 0,
      at: Date.now()
    });
    toast(tr('Shared! Others can find it in the gallery.'));
    cbTabSet('gal');
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
/* фоны, которыми поделились люди */
async function cbGalDraw() {
  const box = $('cbb');
  if (!fbOn()) {
    box.innerHTML = `<p class="hint">${esc(tr('The gallery works in the online version of Voxelify'))}</p>`;
    return;
  }
  box.innerHTML = `<div class="rb chtabs"><button class="tg${cbSort === 'top' ? ' on' : ''}" data-cbs="top">${esc(tr('Popular'))}</button><button class="tg${cbSort === 'new' ? ' on' : ''}" data-cbs="new">${esc(tr('New'))}</button>${myUid() ? `<button class="tg${cbSort === 'mine' ? ' on' : ''}" data-cbs="mine">${esc(tr('Mine'))}</button>` : ''}</div><div class="cbgal"><div class="tgwait"><span class="spin"></span></div></div>`;
  try {
    if (!FB) await fbInit();
    const c = FB.db.collection('bgs');
    const s =
      cbSort === 'mine'
        ? await c.where('uid', '==', myUid()).limit(25).get()
        : await c
            .orderBy(cbSort === 'top' ? 'dls' : 'at', 'desc')
            .limit(30)
            .get();
    cbGal = s.docs.map(d => ({ id: d.id, ...d.data() }));
    if (cbTab !== 'gal') return;
    const g = box.querySelector('.cbgal');
    g.innerHTML = cbGal.length
      ? cbGal
          .map(
            b =>
              `<div class="cbcard"><canvas width="240" height="135" data-cbth="${esc(b.id)}"></canvas><b>${esc(b.name || '')}</b><small><button class="lnk" data-cbu="${esc(b.uid)}">@${esc(b.handle || '')}</button> · ${ico('dl')} ${nfmt(b.dls)}</small><div class="rb"><button class="tg on" data-cbuse="${esc(b.id)}">${esc(tr('Use'))}</button>${b.uid === myUid() || ADM ? `<button class="g" data-cbdel="${esc(b.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button>` : ''}</div></div>`
          )
          .join('')
      : `<p class="hint">${esc(tr(cbSort === 'mine' ? 'You haven’t shared backgrounds yet.' : 'No backgrounds yet. Be the first to share one!'))}</p>`;
    g.querySelectorAll('[data-cbth]').forEach(cv => {
      const b = cbGal.find(x => x.id === cv.dataset.cbth),
        s = cbClean(b),
        st = { img: cbImgOf(s) },
        d = () => cbDraw(cv.getContext('2d'), cv.width, cv.height, 3, s, st);
      d();
      if (st.img) st.img.onload = d;
    });
  } catch (e) {
    box.querySelector('.cbgal').innerHTML =
      `<p class="hint">${esc(tr('Couldn’t reach Google. Check the internet and try again.'))}</p>`;
  }
}
/* поставить чужой фон себе */
async function cbUse(id) {
  const b = cbGal.find(x => x.id === id);
  if (!b) return;
  CB = cbClean(b);
  cbSave();
  cfg.bgtpl = 'custom';
  persist();
  bgShown = '';
  applyLook();
  toast(trf('Background “{n}” set', { n: b.name || '' }));
  const seen = JSON.parse(localStorage.getItem('voxelify-cbdl') || '[]');
  if (!seen.includes(id) && myUid()) {
    try {
      await FB.db
        .collection('bgs')
        .doc(id)
        .update({ dls: firebase.firestore.FieldValue.increment(1) });
      seen.push(id);
      localStorage.setItem('voxelify-cbdl', JSON.stringify(seen.slice(-300)));
    } catch (e) {}
  }
}
async function cbDel(id) {
  try {
    await FB.db.collection('bgs').doc(id).delete();
    cbGalDraw();
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
/* настройки: кнопка «Свой» рядом с живыми фонами */
{
  const seg = document.querySelector('.seg[data-k="bgtpl"]');
  if (seg) {
    seg.insertAdjacentHTML('beforeend', `<button data-v="custom">${esc(tr('Your own'))}</button>`);
    seg
      .closest('.fld')
      .insertAdjacentHTML(
        'afterend',
        `<div class="fld"><span>${esc(tr('Your own background'))}</span><div class="rb"><button class="tg" id="cbgo">${ico('wall')} ${esc(tr('Create or download'))}</button></div><small class="hint">${esc(tr('Choose a kind, colors and speed, or put your own picture. You can share it, and download backgrounds made by other people.'))}</small></div>`
      );
  }
}
$('cbgo').onclick = cbOpen;
document.addEventListener('click', e => {
  const b = e.target.closest('.seg[data-k="bgtpl"] [data-v="custom"]');
  if (b)
    setTimeout(() => {
      bgShown = '';
      applyLook();
    }, 0);
});
window.__socReady2 = 1;
