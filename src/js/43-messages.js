/* ─── Единое окно сообщений, полоса прокрутки ─── */
/* #сообщения: личные чаты, группы и серверы в одном окне, чаты как в Telegram */
const DMV = { on: false },
  DMC = {},
  DRE = { re: null, ed: null },
  TY = { v: {}, t: 0, id: '' };
/* окно чатов становится панелью окна серверов: слева список, справа открытый чат */
(() => {
  const C = $('chats'),
    S = $('chsheet');
  C.onclick = null;
  const L = document.createElement('div');
  L.id = 'chlst';
  L.innerHTML = `<div class="chlh"><b>${esc(tr('Chats'))}</b></div><label class="chqw">${ico('search')}<input id="chq" type="search" autocomplete="off" placeholder="${esc(tr('Search'))}" aria-label="${esc(tr('Search'))}"></label><div id="chls"></div>`;
  const M = document.createElement('div');
  M.id = 'chmain';
  [...S.children].forEach(x => M.append(x));
  S.append(L, M);
  $('chsay').insertAdjacentHTML(
    'beforebegin',
    `<div id="chre" hidden><span class="chrei">${ico('reply')}<span><b></b><small></small></span></span><button class="g" id="chrex" aria-label="${esc(tr('Cancel'))}">${ico('x')}</button></div>`
  );
  $('chb2').insertAdjacentHTML(
    'afterend',
    `<button id="chdown" hidden title="${esc(tr('To the newest messages'))}"><span>${esc(tr('You are viewing older messages'))}</span>${ico('chev')}</button>`
  );
  $('svd').append(C);
})();
function hmOnly(t) {
  return new Date(+t || 0).toLocaleTimeString(document.documentElement.lang || undefined, { hour: '2-digit', minute: '2-digit' });
}
function dmView() {
  const V = $('svd');
  if (DMV.on && !V.hidden) V.dataset.view = SOC.open ? 'dmmsg' : 'dm';
}
function dmShow() {
  const V = $('svd');
  if (FB)
    try {
      svStart();
    } catch (e) {}
  DMV.on = true;
  if (V.hidden) {
    showAnim(V);
    try {
      svPres(true);
    } catch (e) {}
  }
  svDraw();
  dmView();
}
function dmOff() {
  const was = DMV.on;
  DMV.on = false;
  dmReSet(null);
  chatClose();
  $('chats').hidden = true;
  const V = $('svd');
  if (was && /^dm/.test(V.dataset.view || '')) {
    let d = null;
    try {
      d = svD();
    } catch (e) {}
    V.dataset.view = d ? SV.view : 'list';
    svDraw();
  }
}
function dmIdle() {
  $('chmain').classList.add('idle');
  $('chtt').textContent = '';
  $('chback').hidden = true;
  $('chcall').hidden = true;
  $('chsay').hidden = true;
  $('chdown').hidden = true;
  dmReSet(null);
  const b = $('chb2');
  if (!b.querySelector('.chpick'))
    b.innerHTML = `<div class="chpick">${ico('chat')}<p>${esc(tr('Choose a chat to start messaging'))}</p></div>`;
  dmView();
}
function dmMark() {
  const q = ($('chq').value || '').trim().toLowerCase();
  $('chls')
    .querySelectorAll('.chrow')
    .forEach(r => {
      r.classList.toggle('on', !!SOC.open && r.dataset.chopen === SOC.open);
      r.hidden = !!q && !r.textContent.toLowerCase().includes(q);
    });
}
$('chq').addEventListener('input', dmMark);
/* значок на кнопке в шапке считает личные чаты и заявки в друзья; упоминание на сервере показывает «@» */
function chbBadge() {
  const b = $('chb');
  if (!b) return;
  const i = b.querySelector('.chbn');
  if (!i) return;
  const n = unreadN() + reqN();
  let s = 0;
  try {
    s = Math.max(0, ...SV.my.map(x => (svD(x) ? svUnS(x) : 0)));
  } catch (e) {}
  i.hidden = !n && !s;
  i.textContent = n ? (n > 9 ? '9+' : String(n)) : s > 1 ? '@' : '';
}
/* показать окно сообщений */
function chatOpenView(id) {
  if ($('svd').hidden || $('chats').hidden || !DMV.on) {
    dmShow();
    if ($('chats').hidden) showAnim($('chats'));
    chatsDraw();
  }
  dmReSet(null);
  $('chmain').classList.remove('idle');
  if (DMV.on) $('svd').dataset.view = 'dmmsg';
  $('chls')
    .querySelectorAll('.chrow')
    .forEach(r => r.classList.toggle('on', r.dataset.chopen === id));
}
/* сообщения из памяти, шапка, «печатает…» */
function chatOpenDone(id) {
  if (SOC.open === id) {
    if (!SOC.msgs.length && DMC[id]) {
      SOC.msgs = DMC[id];
      msgsDraw();
    }
    TY.v[id] = (SOC.chats[id] || {})['ty_' + pairOther(id, myUid())];
    dmHead();
    dmMark();
  }
  dmView();
}
/* забыть начатый ответ */
function chatCloseReply() {
  DRE.re = DRE.ed = null;
  const B = $('chre');
  if (B) B.hidden = true;
}
/* колонка: сверху «Чаты», потом серверы и группы */
$('svr').addEventListener(
  'click',
  e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.svdm) {
      e.stopPropagation();
      chatsOpen();
      return;
    }
    if (DMV.on && (b.dataset.svs || b.dataset.sva)) dmOff();
  },
  true
);
/* кнопка личных чатов слева */
function svDrawChatsBtn() {
  try {
    chbBadge();
    const V = $('svd');
    if (V.hidden) return;
    const R = $('svr'),
      n = unreadN() + reqN();
    if (R.firstElementChild && !R.querySelector('[data-svdm]'))
      R.firstElementChild.insertAdjacentHTML(
        'afterend',
        `<button class="svi dmh${DMV.on ? ' on' : ''}" data-svdm="1" title="${esc(tr('Chats'))}" aria-label="${esc(tr('Chats'))}">${ico('chat')}${n ? `<i class="m">${n > 9 ? '9+' : n}</i>` : ''}</button><span class="svsep"></span>`
      );
    if (DMV.on) {
      R.querySelectorAll('[data-svs].on').forEach(b => b.classList.remove('on'));
      dmView();
    }
  } catch (e) {}
}
socUpd = (f =>
  function () {
    const r = f.apply(this, arguments);
    try {
      chbBadge();
      if (!$('svd').hidden) svDraw();
      const u = myUid();
      for (const [id, c] of Object.entries(SOC.chats)) {
        const v = c['ty_' + pairOther(id, u)];
        if (id in TY.v && v !== TY.v[id] && id === SOC.open) {
          TY.t = Date.now();
          TY.id = id;
        }
        TY.v[id] = v;
      }
      dmHead();
    } catch (e) {}
    return r;
  })(socUpd);
/* «печатает…»: метка на чате, не чаще раза в 4 секунды, пока вы печатаете */
let tyAt = 0;
$('chmsg').addEventListener('input', () => {
  const id = SOC.open,
    u = myUid();
  if (!id || !u || !FB || !$('chmsg').value.trim() || DRE.ed) return;
  const n = Date.now();
  if (n - tyAt < 4000) return;
  tyAt = n;
  FB.db
    .collection('chats')
    .doc(id)
    .update({ ['ty_' + u]: n })
    .catch(() => {});
});
function dmName() {
  const s = $('chtt').querySelector('.chtop>span:last-child');
  return s && s.firstChild ? s.firstChild.textContent : '';
}
/* Шапка личного чата. Все шаги по порядку */
function dmHead() {
  dmHeadMain();
  /* «Слушает сейчас» */
  try {
    lnHead();
  } catch (e) {}
}
/* основа: шапка личного чата */
function dmHeadMain() {
  const id = SOC.open;
  if (!id || $('chats').hidden) return;
  const s = $('chtt').querySelector('.chtop>span:last-child');
  if (!s) return;
  let st = s.querySelector('.chst');
  if (!st) {
    s.insertAdjacentHTML('beforeend', '<small class="chst"></small>');
    st = s.querySelector('.chst');
  }
  const ty = TY.id === id && Date.now() - TY.t < 6000,
    v = ty ? trf('{a} is typing…', { a: dmName() }) : '';
  if (st.textContent !== v) st.innerHTML = ty ? `<span class="tyd"><i></i><i></i><i></i></span>${esc(v)}` : '';
}
setInterval(() => {
  if (SOC.open && TY.t) dmHead();
}, 1000);
/* ответ и правка */
const dmPrev = m => (m.text && !m.trk ? splCut(m.text, 90) : msgPrev(m.trk ? { text: m.trk.t || tr('Track') } : m));
const dmCanEd = m =>
  m.from === myUid() && typeof m.text === 'string' && !!m.text && !m.trk && !m.img && !m.voice && !m.file && !m.stk && !m.call;
function dmBar() {
  const B = $('chre'),
    m = DRE.ed || DRE.re;
  B.hidden = !m || !SOC.open;
  if (!m) return;
  B.classList.toggle('ed', !!DRE.ed);
  B.querySelector('b').textContent = DRE.ed ? tr('Editing') : m.from === myUid() ? tr('You') : dmName();
  B.querySelector('small').textContent = dmPrev(m);
}
function dmReSet(m, ed) {
  const was = DRE.ed;
  DRE.re = ed ? null : m || null;
  DRE.ed = ed ? m : null;
  if (was && !ed && $('chmsg')) {
    $('chmsg').value = '';
    try {
      micSwap();
    } catch (e) {}
  }
  if ($('chre')) dmBar();
}
function dmEdStart(m) {
  dmReSet(m, true);
  const i = $('chmsg');
  i.value = m.text;
  try {
    micSwap();
  } catch (e) {}
  i.focus();
  i.setSelectionRange(i.value.length, i.value.length);
}
$('chrex').onclick = () => dmReSet(null);
/* стрелка вверх в пустом поле: изменить своё последнее сообщение */
$('chmsg').addEventListener('keydown', e => {
  if (e.key !== 'ArrowUp' || e.target.value || DRE.ed || DRE.re || !SOC.open) return;
  const m = (SOC.msgs || []).filter(dmCanEd).sort((a, b) => (+b.at || 0) - (+a.at || 0))[0];
  if (!m) return;
  e.preventDefault();
  dmEdStart(m);
});
/* Esc отступает по одному шагу: меню, потом ответ или правка, потом открытый чат */
function dmEsc(e) {
  if (e.key !== 'Escape' || $('svd').hidden || document.querySelector('.imgv')) return false;
  const stop = () => {
    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  };
  if (cmOpen) {
    hideMenu();
    return stop();
  }
  if (Date.now() - cmShutAt < 80) return stop();
  if (!DMV.on || $('chats').hidden || !SOC.open) return false;
  if (DRE.re || DRE.ed) {
    dmReSet(null);
    return stop();
  }
  if (!$('callui').hidden || !$('pub').hidden) return false;
  chatClose();
  chatsDraw();
  return stop();
}
async function dmEdit(m, t) {
  const id = SOC.open;
  t = String(t).trim().slice(0, 1000);
  if (!id || !t) return false;
  if (t === m.text) return true;
  try {
    const r = FB.db.collection('chats').doc(id);
    await r
      .collection('m')
      .doc(m.id)
      .update({ text: t, ed: Date.now(), ...(m.text !== t ? ehAdd(m, 1000) : {}) })
      .catch(e =>
        e && e.code === 'permission-denied' && m.text !== t
          ? r.collection('m').doc(m.id).update({ text: t, ed: Date.now() })
          : Promise.reject(e)
      );
    const c = SOC.chats[id];
    if (c && c.last && +c.last.at === +m.at) r.update({ 'last.text': splCut(t, 80) }).catch(() => {});
    return true;
  } catch (e) {
    toast(tr('Not allowed.'));
    return false;
  }
}
/* реакции: одна на человека, повторное нажатие снимает */
async function dmRx(m, e) {
  const id = SOC.open,
    u = myUid();
  if (!id || !u) return;
  const cur = (m.rx || {})[u];
  try {
    await FB.db
      .collection('chats')
      .doc(id)
      .collection('m')
      .doc(m.id)
      .update({ ['rx.' + u]: cur === e ? firebase.firestore.FieldValue.delete() : e });
  } catch (x) {
    toast(tr('Not allowed.'));
  }
}
/* пункты меню личного сообщения */
function dmItems(m) {
  const me = myUid(),
    mine = m.from === me,
    /* собеседник: нужен напоминанию */
    u = SOC.open ? pairOther(SOC.open, me) : '',
    c = u && USERC[u] && USERC[u].d,
    nm = c ? c.name || c.handle || '' : '';
  return [
    { chips: SVRX.map(e => ({ l: e, f: () => dmRx(m, e) })), lbl: tr('Reaction'), emo: 1 },
    {
      ic: 'reply',
      l: tr('Reply'),
      f: () => {
        dmReSet(m);
        $('chmsg').focus();
      }
    },
    ...(dmCanEd(m) ? [{ ic: 'edit', l: tr('Edit'), f: () => dmEdStart(m) }] : []),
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
    ...(u
      ? [
          {
            ic: 'alarm',
            l: tr('Remind me'),
            f: () => rmdNew({ k: 'dm', u, mid: m.id, text: rmdTxt(m), who: mine ? '' : nm, where: nm })
          }
        ]
      : []),
    { sep: 1 },
    mine
      ? { ic: 'trash', l: tr('Delete'), danger: 1, f: () => delAsk(() => msgDel(m.id)) }
      : {
          ic: 'warn',
          l: tr('Report'),
          danger: 1,
          f: () =>
            msgReport({
              where: 'dm',
              path: `chats/${SOC.open}/m/${m.id}`,
              from: m.from,
              text: String(m.text || (m.img ? '[photo]' : m.voice ? '[voice]' : '[file]')).slice(0, 500)
            })
        }
  ];
}
/* меню сообщения: правая кнопка или долгое нажатие. false — сообщения уже нет */
function dmMsgCtx(x, y, row) {
  const m = SOC.msgs.find(q => q.id === row.dataset.mid);
  if (!m) return false;
  showMenu(x, y, dmItems(m), row);
  return true;
}

/* список сообщений меняет только изменившееся: картинки не мигают, ничего не прыгает */
function chPut(box, near, list) {
  box._stick = near || !box._init;
  if (!list) {
    box.innerHTML = `<p class="hint chemp">${esc(tr('No messages yet. Say hi!'))}</p>`;
    box._init = 1;
    return;
  }
  const it = [];
  for (const s of list) {
    let x = s;
    if (x.startsWith('<div class="chday">')) {
      const j = x.indexOf('</div>') + 6;
      it.push(['d:' + x.slice(0, j), x.slice(0, j)]);
      x = x.slice(j);
    }
    const k = (x.match(/data-mid="([^"]*)"/) || [])[1];
    it.push(['m:' + k, x]);
  }
  const old = new Map();
  for (const el of [...box.children]) {
    if (el._k && !old.has(el._k)) old.set(el._k, el);
    else el.remove();
  }
  const first = box.firstElementChild && box.firstElementChild._k,
    fb = box.scrollHeight - box.scrollTop,
    keep = new Set();
  let prev = null;
  for (const [k, h] of it) {
    if (keep.has(k)) continue;
    let el = old.get(k);
    if (!el || el._h !== h) {
      const t = document.createElement('template');
      t.innerHTML = h;
      const n = t.content.firstElementChild;
      if (!n) continue;
      n._k = k;
      n._h = h;
      if (el) el.replaceWith(n);
      el = n;
    }
    keep.add(k);
    const want = prev ? prev.nextSibling : box.firstChild;
    if (el !== want) box.insertBefore(el, want);
    prev = el;
  }
  for (const [k, el] of old) if (!keep.has(k)) el.remove();
  if (near || !box._init) {
    box.scrollTop = box.scrollHeight;
    if (box.clientHeight) box._init = 1;
  } else if (first && box.firstElementChild && box.firstElementChild._k !== first) box.scrollTop = box.scrollHeight - fb;
}
const rxHtml = m => {
  const r = m.rx && typeof m.rx === 'object' ? m.rx : {},
    c = {},
    u = myUid();
  for (const [k, v] of Object.entries(r)) if (typeof v === 'string' && v && v.length <= 16) (c[v] = c[v] || []).push(k);
  return Object.entries(c)
    .map(
      ([e, us]) =>
        `<button class="chrx${us.includes(u) ? ' on' : ''}" data-chrx="${esc(e)}">${rxH(e)}${us.length > 1 ? `<b>${us.length}</b>` : ''}</button>`
    )
    .join('');
};
/* пока вы читаете старое, верхнее сообщение остаётся на месте после любого обновления */
function dmAnchor(b) {
  if (!b || !b.isConnected || !b.clientHeight) return null;
  const top = b.getBoundingClientRect().top;
  for (const el of b.children) {
    if (!el.dataset || !el.dataset.mid) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom > top + 1) return { id: el.dataset.mid, y: r.top - top };
  }
  return null;
}
function dmKeep(b, a) {
  if (!a) return;
  const el = b.querySelector(`.chm[data-mid="${CSS.escape(a.id)}"]`);
  if (!el) return;
  const d = el.getBoundingClientRect().top - b.getBoundingClientRect().top - a.y;
  if (Math.abs(d) > 1) b.scrollTop += d;
}
/* запомнить место в ленте, чтобы она не прыгнула */
function msgsPlace() {
  const b0 = $('chm'),
    an = b0 && !b0._stick ? dmAnchor(b0) : null;
  return { b0, an };
}
/* ответы, реакции, пометка «изменено», возврат на место */
function msgsDetails(b0, an) {
  const box = $('chm');
  if (!box || !SOC.open) return;
  DMC[SOC.open] = SOC.msgs;
  const u = myUid(),
    x = pairOther(SOC.open, u);
  let pm = null;
  for (const m of SOC.msgs) {
    const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
    if (!el) {
      pm = null;
      continue;
    }
    const pe = el.previousElementSibling;
    el.classList.toggle(
      'grp',
      !!(pm && pe && pe.classList.contains('chm') && pm.from === m.from && (+m.at || 0) - (+pm.at || 0) < 180000)
    );
    pm = m;
    if (m.re && typeof m.re === 'object' && !el.querySelector(':scope>.chq')) {
      const q = m.re;
      el.insertAdjacentHTML(
        'afterbegin',
        `<button class="chq" data-chq="${esc(String(q.i || ''))}"><b>${esc(q.f === u ? tr('You') : dmName())}</b><span>${esc(String(q.t || ''))}</span></button>`
      );
    }
    const sm = el.querySelector(':scope>small');
    if (sm && !!m.ed !== !!sm.querySelector('.ched')) {
      if (m.ed) sm.insertAdjacentHTML('afterbegin', edTag(m.ed));
      else sm.querySelector('.ched').remove();
    }
    const rh = rxHtml(m);
    if (el._rx !== rh) {
      el._rx = rh;
      let w = el.querySelector(':scope>.chrxs');
      if (!rh) {
        if (w) w.remove();
      } else {
        if (!w) {
          (sm || el).insertAdjacentHTML(sm ? 'beforebegin' : 'beforeend', '<span class="chrxs"></span>');
          w = el.querySelector(':scope>.chrxs');
        }
        w.innerHTML = rh;
      }
    }
  }
  const l = SOC.msgs[SOC.msgs.length - 1];
  if (l && l.from === x && l.id !== TY.last) {
    TY.last = l.id;
    if (TY.id === SOC.open) TY.t = 0;
  }
  if (box._stick) box.scrollTop = box.scrollHeight;
  else if (box === b0) dmKeep(box, an);
  dmDown();
}
/* догрузившаяся картинка оставляет чат внизу, если вы были внизу */
$('chb2').addEventListener(
  'load',
  () => {
    const b = $('chm');
    if (b && b._stick) b.scrollTop = b.scrollHeight;
  },
  true
);
/* старые сообщения грузятся при прокрутке вверх; стрелка возвращает к новым */
function dmSub(id) {
  return FB.db
    .collection('chats')
    .doc(id)
    .collection('m')
    .orderBy('at', 'desc')
    .limit(SOC.lim)
    .onSnapshot(
      { includeMetadataChanges: true },
      s => {
        if (SOC.open !== id) return;
        if (s.size < SOC.msgs.length && s.metadata && s.metadata.fromCache) return;
        SOC.more = s.size >= SOC.lim;
        SOC.msgs = s.docs.map(d => ({ id: d.id, ...d.data(), _p: d.metadata && d.metadata.hasPendingWrites })).reverse();
        msgsDraw();
        chatRead(id);
      },
      () => {}
    );
}
function dmDown() {
  const b = $('chm'),
    d = $('chdown');
  if (!b || !d) return;
  d.hidden = b.scrollHeight - b.scrollTop - b.clientHeight < 300;
}
document.addEventListener(
  'scroll',
  e => {
    const b = e.target;
    if (!b || b.id !== 'chm') return;
    b._stick = b.scrollHeight - b.scrollTop - b.clientHeight < 120;
    dmDown();
    if (b._init && b.scrollTop < 120 && SOC.more && !SOC.ldg && SOC.open && FB) {
      SOC.ldg = 1;
      SOC.lim = (SOC.lim || 80) + 80;
      const id = SOC.open;
      try {
        SOC.mUnsub && SOC.mUnsub();
      } catch (x) {}
      SOC.mUnsub = dmSub(id);
      setTimeout(() => (SOC.ldg = 0), 900);
    }
  },
  true
);
$('chdown').onclick = () => {
  const b = $('chm');
  if (!b) return;
  b._stick = true;
  const end = b.scrollHeight - b.clientHeight;
  if (end - b.scrollTop > 700) b.scrollTop = end - 700;
  try {
    b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' });
  } catch (e) {}
  setTimeout(() => {
    if (b.scrollHeight - b.scrollTop - b.clientHeight > 4) b.scrollTop = b.scrollHeight;
    dmDown();
  }, 450);
};
$('chb2').addEventListener('click', e => {
  const q = e.target.closest('[data-chq]');
  if (q) {
    const el = $('chm') && $('chm').querySelector(`.chm[data-mid="${CSS.escape(q.dataset.chq)}"]`);
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el.classList.remove('flash');
      void el.offsetWidth;
      el.classList.add('flash');
    } else toast(tr('Not found'));
    return;
  }
  const x = e.target.closest('[data-chrx]');
  if (x) {
    const row = x.closest('.chm'),
      m = row && SOC.msgs.find(q => q.id === row.dataset.mid);
    if (m) dmRx(m, x.dataset.chrx);
  }
});
/* двойной щелчок по сообщению — ответ, как в Telegram на компьютере */
$('chb2').addEventListener('dblclick', e => {
  const row = e.target.closest('.chm[data-mid]');
  if (!row || e.target.closest('button,a,input,.chimg,.chvm,.chfile')) return;
  const m = SOC.msgs.find(q => q.id === row.dataset.mid);
  if (!m) return;
  try {
    getSelection().removeAllRanges();
  } catch (x) {}
  dmReSet(m);
  $('chmsg').focus();
});
if (!$('svd').hidden) svDraw();
chbBadge();
/* #собственная полоса прокрутки на компьютере: над ней остаётся курсор приложения, нажатие и перетаскивание крутят плавно */
const SB = { el: null, ax: 'y', drag: null, goal: null, raf: 0, hideT: 0, over: false };
document.body.insertAdjacentHTML(
  'beforeend',
  '<div id="vsb" class="vsb" aria-hidden="true"><i></i></div><div id="hsb" class="vsb h" aria-hidden="true"><i></i></div>'
);
const sbFine = matchMedia('(hover:hover) and (pointer:fine)');
/* нужна ли своя полоса прокрутки */
function sbOn() {
  document.documentElement.classList.toggle('vsbon', sbFine.matches);
}
sbOn();
try {
  sbFine.addEventListener('change', sbOn);
} catch (e) {}
const sbCan = (el, ax) => {
  if (!el || el.nodeType !== 1) return false;
  if (el === document.documentElement || el === document.body) {
    const s = document.scrollingElement;
    return ax === 'y' ? s.scrollHeight > innerHeight + 1 : s.scrollWidth > innerWidth + 1;
  }
  const c = getComputedStyle(el),
    o = ax === 'y' ? c.overflowY : c.overflowX;
  if (o !== 'auto' && o !== 'scroll') return false;
  return ax === 'y' ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1;
};
/* какую область листать под курсором */
function sbFind(t) {
  let v = null,
    h = null;
  for (let e = t; e && e.nodeType === 1; e = e.parentElement) {
    if (sbCan(e, 'y')) {
      v = e;
      break;
    }
  }
  if (!v && sbCan(document.documentElement, 'y')) v = document.scrollingElement;
  return { v, h };
}
const sbRect = el =>
  el === document.scrollingElement
    ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight }
    : el.getBoundingClientRect();
const SBE = { y: null, x: null };
/* поставить полосу на место */
function sbPlace(ax) {
  const bar = $(ax === 'y' ? 'vsb' : 'hsb'),
    el = SBE[ax];
  if (!el || !el.isConnected || !sbCan(el, ax)) {
    bar.classList.remove('on');
    return;
  }
  const r = sbRect(el),
    L = Math.max(0, r.left),
    T = Math.max(0, r.top),
    R = Math.min(innerWidth, r.right),
    B = Math.min(innerHeight, r.bottom);
  if (R - L < 30 || B - T < 30) {
    bar.classList.remove('on');
    return;
  }
  const th = bar.firstElementChild;
  if (ax === 'y') {
    const len = B - T - 8,
      vis = el.clientHeight || innerHeight,
      all = el.scrollHeight,
      tl = Math.max(28, (len * vis) / all),
      pos = (len - tl) * (el.scrollTop / Math.max(1, all - vis));
    Object.assign(bar.style, { left: R - 12 + 'px', top: T + 4 + 'px', height: len + 'px', width: '12px' });
    th.style.height = tl + 'px';
    th.style.transform = `translateY(${pos}px)`;
  } else {
    const len = R - L - 8,
      vis = el.clientWidth || innerWidth,
      all = el.scrollWidth,
      tl = Math.max(28, (len * vis) / all),
      pos = (len - tl) * (el.scrollLeft / Math.max(1, all - vis));
    Object.assign(bar.style, { left: L + 4 + 'px', top: B - 12 + 'px', width: len + 'px', height: '12px' });
    th.style.width = tl + 'px';
    th.style.transform = `translateX(${pos}px)`;
  }
  bar.classList.add('on');
}
function sbShow() {
  clearTimeout(SB.hideT);
  sbPlace('y');
  sbPlace('x');
  if (!SB.drag && !SB.over)
    SB.hideT = setTimeout(() => {
      if (SB.drag || SB.over) return;
      $('vsb').classList.remove('on');
      $('hsb').classList.remove('on');
    }, 1200);
}
let sbMoveRaf = 0,
  sbLastT = null;
addEventListener(
  'pointermove',
  e => {
    if (!sbFine.matches || e.pointerType !== 'mouse' || SB.drag) return;
    const t = e.target;
    SB.over = !!(t && t.closest && t.closest('.vsb'));
    if (SB.over) {
      clearTimeout(SB.hideT);
      return;
    }
    if (t === sbLastT && $('vsb').classList.contains('on')) return;
    sbLastT = t;
    if (sbMoveRaf) return;
    sbMoveRaf = requestAnimationFrame(() => {
      sbMoveRaf = 0;
      const f = sbFind(sbLastT);
      SBE.y = f.v;
      SBE.x = f.h;
      sbShow();
    });
  },
  { passive: true, capture: true }
);
document.addEventListener(
  'scroll',
  e => {
    if (!sbFine.matches) return;
    const t = e.target === document ? document.scrollingElement : e.target;
    if (t === SBE.y || t === SBE.x) sbShow();
  },
  true
);
addEventListener('resize', () => {
  if (SBE.y || SBE.x) sbShow();
});
/* плавное движение к цели, понемногу каждый кадр */
const sbK = ax => (ax === 'y' ? 'scrollTop' : 'scrollLeft');
function sbGo(el, ax, v) {
  const max = ax === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
  if (!SB.goal || SB.goal.el !== el || SB.goal.ax !== ax) SB.pos = el[sbK(ax)];
  if (SB.bh !== el) {
    sbBh();
    SB.bh = el;
    SB.bh0 = el.style ? el.style.scrollBehavior : '';
    if (el.style) el.style.scrollBehavior = 'auto';
  }
  SB.goal = { el, ax, v: Math.max(0, Math.min(max, v)) };
  if (!SB.raf) SB.raf = requestAnimationFrame(sbStep);
}
function sbBh() {
  const el = SB.bh;
  if (el && el.style) el.style.scrollBehavior = SB.bh0 || '';
  SB.bh = null;
}
function sbStep(now) {
  SB.raf = 0;
  const g = SB.goal;
  if (!g) return;
  const dt = Math.min(100, Math.max(1, now - (SB.lt && now - SB.lt < 200 ? SB.lt : now - 16)));
  SB.lt = now;
  SB.pos += (g.v - SB.pos) * (1 - Math.pow(0.76, dt / 16.7));
  if (Math.abs(g.v - SB.pos) < 0.6) SB.pos = g.v;
  g.el[sbK(g.ax)] = SB.pos;
  if (SB.pos === g.v) {
    if (!SB.drag) {
      SB.goal = null;
      sbBh();
    }
    return;
  }
  SB.raf = requestAnimationFrame(sbStep);
}
/* бегунок идёт за указателем; нажатие на пустую часть плавно ведёт туда и дальше следует, пока держите */
function sbAt(ax, e) {
  const bar = $(ax === 'y' ? 'vsb' : 'hsb'),
    el = SBE[ax],
    r = bar.getBoundingClientRect(),
    th = bar.firstElementChild.getBoundingClientRect(),
    len = ax === 'y' ? r.height : r.width,
    tl = ax === 'y' ? th.height : th.width,
    p = (ax === 'y' ? e.clientY - r.top : e.clientX - r.left) - (SB.drag ? SB.drag.off : tl / 2),
    all = ax === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
  return (p / Math.max(1, len - tl)) * all;
}
document.addEventListener(
  'pointerdown',
  e => {
    const bar = e.target.closest && e.target.closest('.vsb');
    if (!bar || e.button !== 0) return;
    const ax = bar.id === 'vsb' ? 'y' : 'x',
      el = SBE[ax];
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    const th = bar.firstElementChild,
      tr0 = th.getBoundingClientRect(),
      onTh = e.target === th;
    SB.drag = {
      ax,
      el,
      off: onTh ? (ax === 'y' ? e.clientY - tr0.top : e.clientX - tr0.left) : (ax === 'y' ? tr0.height : tr0.width) / 2
    };
    bar.classList.add('drag');
    try {
      bar.setPointerCapture(e.pointerId);
    } catch (x) {}
    sbGo(el, ax, sbAt(ax, e));
  },
  true
);
document.addEventListener(
  'pointermove',
  e => {
    if (!SB.drag) return;
    sbGo(SB.drag.el, SB.drag.ax, sbAt(SB.drag.ax, e));
    sbShow();
  },
  true
);
const sbUp = () => {
  if (!SB.drag) return;
  const el = SB.drag.el;
  $('vsb').classList.remove('drag');
  $('hsb').classList.remove('drag');
  SB.drag = null;
  if (SB.goal && SB.pos === SB.goal.v) {
    SB.goal = null;
    sbBh();
  }
  sbShow();
};
document.addEventListener('pointerup', sbUp, true);
document.addEventListener('pointercancel', sbUp, true);
document.addEventListener(
  'click',
  e => {
    if (e.target.closest && e.target.closest('.vsb')) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true
);
/* колесо мыши останавливает ещё идущее скольжение */
addEventListener(
  'wheel',
  () => {
    if (SB.goal && !SB.drag) {
      SB.goal = null;
      sbBh();
    }
  },
  { passive: true, capture: true }
);
/* колесо над полосой крутит то, к чему она относится */
document.addEventListener(
  'wheel',
  e => {
    const bar = e.target.closest && e.target.closest('.vsb');
    if (!bar) return;
    const el = SBE[bar.id === 'vsb' ? 'y' : 'x'];
    if (!el) return;
    e.preventDefault();
    el.scrollBy({ top: e.deltaY, left: e.deltaX || (bar.id === 'hsb' ? e.deltaY : 0) });
  },
  { passive: false, capture: true }
);

/* #треки в профиле: любой порядок перетаскиванием; трек из списка на кнопку профиля — закрепить */
function pinMove(from, to, after) {
  const L = pinsOf(prof);
  if (!L[from] || !L[to] || from === to) return;
  const k = L.splice(from, 1)[0];
  let j = to > from ? to - 1 : to;
  if (after) j++;
  L.splice(j, 0, k);
  prof.pins = L;
  profSave();
  pinRedraw();
}
document.addEventListener(
  'dragstart',
  e => {
    if (e.target.closest && e.target.closest('#ppins')) e.preventDefault();
  },
  true
);
const PD = {};
const pinCard = el => el && el.closest && el.closest('#ppins .pinc[data-pin]');
const pinAfter = (c, x, y) => {
  const r = c.getBoundingClientRect(),
    w = c.parentElement.getBoundingClientRect().width;
  return r.width > w * 0.9 ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
};
function pinHl(c, after) {
  document.querySelectorAll('#ppins .pindb,#ppins .pinda').forEach(x => x.classList.remove('pindb', 'pinda'));
  if (c) c.classList.add(after ? 'pinda' : 'pindb');
}
document.addEventListener(
  'pointerdown',
  e => {
    const c = pinCard(e.target);
    if (!c || e.button !== 0 || e.target.closest('.pinx')) return;
    Object.assign(PD, {
      c,
      x: e.clientX,
      y: e.clientY,
      on: false,
      id: e.pointerId,
      touch: e.pointerType !== 'mouse',
      armed: e.pointerType === 'mouse',
      t: 0
    });
    if (PD.touch)
      PD.t = setTimeout(() => {
        PD.armed = true;
        try {
          navigator.vibrate && navigator.vibrate(12);
        } catch (x) {}
      }, 400);
  },
  true
);
document.addEventListener(
  'pointermove',
  e => {
    if (!PD.c || e.pointerId !== PD.id) return;
    const d = Math.hypot(e.clientX - PD.x, e.clientY - PD.y);
    if (!PD.armed) {
      if (d > 8) {
        clearTimeout(PD.t);
        PD.c = null;
      }
      return;
    }
    if (!PD.on) {
      if (d < 6) return;
      PD.on = true;
      PD.c.classList.add('pinlift');
      try {
        PD.c.setPointerCapture(e.pointerId);
      } catch (x) {}
    }
    e.preventDefault();
    PD.c.style.transform = `translate(${e.clientX - PD.x}px,${e.clientY - PD.y}px)`;
    PD.c.style.pointerEvents = 'none';
    const u = pinCard(document.elementFromPoint(e.clientX, e.clientY));
    PD.c.style.pointerEvents = '';
    PD.over = u && u !== PD.c ? u : null;
    PD.after = PD.over ? pinAfter(PD.over, e.clientX, e.clientY) : false;
    pinHl(PD.over, PD.after);
  },
  { capture: true, passive: false }
);
document.addEventListener(
  'touchmove',
  e => {
    if (PD.c && PD.armed) e.preventDefault();
  },
  { passive: false }
);
const pinUp = e => {
  clearTimeout(PD.t);
  const c = PD.c;
  if (!c) return;
  PD.c = null;
  if (!PD.on) {
    /* подержали пальцем и отпустили на месте: меню трека вместо проигрывания */
    if (PD.touch && PD.armed && e.type === 'pointerup') {
      PD.stop = Date.now();
      showMenu(e.clientX, e.clientY, pinMenu(+c.dataset.pin), c);
    }
    return;
  }
  c.classList.remove('pinlift');
  c.style.transform = '';
  pinHl(null);
  PD.stop = Date.now();
  if (PD.over) pinMove(+c.dataset.pin, +PD.over.dataset.pin, PD.after);
};
document.addEventListener('pointerup', pinUp, true);
document.addEventListener('pointercancel', pinUp, true);
document.addEventListener(
  'click',
  e => {
    if (Date.now() - (PD.stop || 0) < 350 && e.target.closest && e.target.closest('#ppins')) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);
document.addEventListener(
  'contextmenu',
  e => {
    if (PD.c && PD.armed && PD.touch) e.preventDefault();
  },
  true
);
/* трек, брошенный на кнопку профиля (или открытый профиль), закрепляется там */
const pinTgt = el => el && el.closest && el.closest('#meb,#ppins');
document.addEventListener(
  'dragover',
  e => {
    if (!rdId) return;
    const p = pinTgt(e.target);
    document.querySelectorAll('.pindrop').forEach(x => {
      if (x !== p) x.classList.remove('pindrop');
    });
    if (!p) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      e.dataTransfer.dropEffect = 'copy';
    } catch (x) {}
    p.classList.add('pindrop');
  },
  true
);
document.addEventListener(
  'drop',
  async e => {
    const p = pinTgt(e.target);
    if (!p || !rdId) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    p.classList.remove('pindrop');
    const t = tracks.find(x => x.id === rdId);
    rdId = 0;
    document.documentElement.classList.remove('rowdrag');
    if (!t) return;
    if (pinHas(t)) {
      toast(tr('Pinned to your profile'));
      return;
    }
    await pinToggle(t);
  },
  true
);
document.addEventListener(
  'dragend',
  () => document.querySelectorAll('.pindrop').forEach(x => x.classList.remove('pindrop')),
  true
);

/* #перенос трека вверх мышью работает везде: разрешены и перемещение, и копирование */
addEventListener('dragstart', e => {
  const r = rdRow(e.target);
  if (r && e.dataTransfer)
    try {
      e.dataTransfer.effectAllowed = 'copyMove';
    } catch (x) {}
});
