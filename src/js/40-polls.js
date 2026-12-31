/* ─── Опросы, списки дел, новости, любимые треки ─── */
/* ================= #Опросы, списки дел и новости в чатах и группах; любимые треки в профиле; кадры видео как обложки; «Вам звонят» и «Новые сообщения от …» в уведомлениях; подсказка сначала настроить приложение ================= */
/* #что несут опрос, список дел и новость */
const CXL = 'abcdefghijklmnopqrst';
const cxPoll = p => {
  p = p && typeof p === 'object' ? p : {};
  return {
    q: String(p.q || '').slice(0, 200),
    o: (Array.isArray(p.o) ? p.o : []).slice(0, 10).map(x => String(x || '').slice(0, 80)),
    m: !!p.m
  };
};
const cxList = c => {
  c = c && typeof c === 'object' ? c : {};
  return {
    t: String(c.t || '').slice(0, 120),
    i: (Array.isArray(c.i) ? c.i : []).slice(0, 20).map(x => String(x || '').slice(0, 100))
  };
};
const cxNews = n => {
  n = n && typeof n === 'object' ? n : {};
  return {
    h: String(n.h || '').slice(0, 120),
    b: String(n.b || '').slice(0, 3000),
    p: (Array.isArray(n.p) ? n.p : [])
      .filter(x => typeof x === 'string' && x.length < 400000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x))
      .slice(0, 3)
  };
};
const cxIx = (s, n) => [...new Set([...String(s || '')].map(c => CXL.indexOf(c)).filter(i => i >= 0 && i < n))];
const cxOf = m => {
  if (!m) return null;
  const x = m.file && typeof m.file === 'object' && !m.file.mid ? m.file : m;
  return x.poll
    ? { k: 'poll', d: cxPoll(x.poll) }
    : x.cl
      ? { k: 'cl', d: cxList(x.cl) }
      : x.news
        ? { k: 'news', d: cxNews(x.news) }
        : null;
};
/* голоса и галочки: в группе едут на реакциях сообщения (одна короткая метка на человека), в личном чате — на самом чате */
function cxVotes(m, w, P) {
  if (w === 'dm') {
    const c = SOC.chats[SOC.open] || {};
    return Object.assign({}, (c.pv || {})[m.id] || {});
  }
  const V = {};
  for (const [u, s] of Object.entries(m.rx || {})) {
    if (typeof s !== 'string') continue;
    const t = s.split(',').find(x => x[0] === P && /^[pc][a-t]*$/.test(x));
    if (t && t.length > 1) V[u] = t.slice(1);
  }
  return V;
}
const CXN = {};
function cxName(u, w, real) {
  if (u === cxMe(w)) return real ? (w === 'sv' ? (svU(u) || {}).name : prof && prof.name) || '' : tr('You');
  if (w === 'sv') return (svU(u) || {}).name || '';
  if (CXN[u] === undefined) {
    CXN[u] = '';
    userGet(u)
      .then(d => {
        CXN[u] = (d && (d.name || d.handle)) || '';
        if (SOC.open) msgsDraw();
      })
      .catch(() => {});
  }
  return CXN[u];
}
const cxMe = w => (w === 'dm' ? myUid() : SV.uid);

/* #рисование */
function cxPollHtml(p, V, me, mid, w) {
  const n = p.o.length,
    cnt = p.o.map(() => 0);
  let voters = 0;
  for (const s of Object.values(V)) {
    const ix = cxIx(s, n);
    if (ix.length) voters++;
    ix.forEach(i => cnt[i]++);
  }
  const mine = cxIx(V[me], n),
    show = mine.length > 0;
  return `<div class="cxc cxpoll" data-cxm="${esc(mid)}" data-cxw="${w}" data-cxk="poll"><div class="cxhd">${ico('vote')}<span>${esc(tr(p.m ? 'Poll · several answers' : 'Poll'))}</span></div><b class="cxq">${esc(p.q)}</b><div class="cxos">${p.o
    .map((o, i) => {
      const pc = voters ? Math.round((cnt[i] / voters) * 100) : 0,
        on = mine.includes(i);
      return `<button class="cxo${on ? ' on' : ''}${show ? ' res' : ''}${p.m ? ' mul' : ''}" data-cxo="${i}" aria-pressed="${on}"><i style="width:${show ? pc : 0}%"></i><span class="cxmk">${on ? ico('check') : ''}</span><span class="cxot">${esc(o)}</span>${show ? `<em>${pc}%</em>` : ''}</button>`;
    })
    .join(
      ''
    )}</div><div class="cxft"><small>${esc(trf('Votes: {n}', { n: voters }))}</small>${show ? `<button class="g cxun" data-cxun>${esc(tr('Retract vote'))}</button>` : ''}</div></div>`;
}
function cxListHtml(c, V, me, mid, w) {
  const n = c.i.length,
    by = c.i.map(() => []);
  for (const [u, s] of Object.entries(V)) cxIx(s, n).forEach(i => by[i].push(u));
  const done = by.filter(x => x.length).length;
  return `<div class="cxc cxlist" data-cxm="${esc(mid)}" data-cxw="${w}" data-cxk="cl"><div class="cxhd">${ico('list')}<span>${esc(tr('Checklist'))}</span></div>${c.t ? `<b class="cxq">${esc(c.t)}</b>` : ''}<div class="cxis">${c.i
    .map((t, i) => {
      const on = by[i].length > 0,
        nm = by[i]
          .map(u => cxName(u, w))
          .filter(Boolean)
          .join(', ');
      return `<button class="cxi${on ? ' on' : ''}" data-cxi="${i}" role="checkbox" aria-checked="${on}"><span class="cxck">${on ? ico('check') : ''}</span><span class="cxit">${esc(t)}</span>${nm ? `<small>${esc(nm)}</small>` : ''}</button>`;
    })
    .join('')}</div><div class="cxft"><small>${esc(trf('Done: {n} of {m}', { n: done, m: n }))}</small></div></div>`;
}
const cxHead = d => d.h || (String(d.b).split(/(?<=[.!?…])\s|\n/)[0] || '').slice(0, 90);
function cxPaper(d, from, at, w, full) {
  const h = cxHead(d),
    rest = d.h ? d.b : String(d.b).slice(h.length).replace(/^\s+/, ''),
    day = new Date(+at || Date.now()).toLocaleDateString(cfg.lang || undefined, {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  return `<div class="cxpp${full ? ' full' : ''}"><div class="cxnm"><span>${esc(day)}</span><b>${esc(tr('News'))}</b><span>${esc(cxName(from, w, 1))}</span></div>${h ? `<h3 class="cxnh">${esc(h)}</h3>` : ''}${d.p.length ? `<div class="cxph n${d.p.length}">${d.p.map((p, i) => `<img src="${p}" alt="${esc(trf('Photo {n}', { n: i + 1 }))}" loading="lazy">`).join('')}</div>` : ''}${
    rest
      ? `<div class="cxnb">${esc(rest)
          .replace(/\n{2,}/g, '</p><p>')
          .replace(/\n/g, '<br>')
          .replace(/^/, '<p>')}</p></div>`
      : ''
  }</div>`;
}
function cxNewsHtml(d, m, w) {
  return `<div class="cxc cxnews" data-cxm="${esc(m.id)}" data-cxw="${w}" data-cxk="news">${cxPaper(d, m.from, m.at, w, false)}<button class="cxrd" data-cxrd>${esc(tr('Read the whole issue'))}</button></div>`;
}
function cxHtml(m, w) {
  const x = cxOf(m);
  if (!x) return '';
  const me = cxMe(w);
  if (x.k === 'poll' && x.d.q && x.d.o.length >= 2) return cxPollHtml(x.d, cxVotes(m, w, 'p'), me, m.id, w);
  if (x.k === 'cl' && x.d.i.length) return cxListHtml(x.d, cxVotes(m, w, 'c'), me, m.id, w);
  if (x.k === 'news' && (x.d.b || x.d.p.length)) return cxNewsHtml(x.d, m, w);
  return '';
}
/* видео, отправленное файлом, показывает свой кадр обложкой */
const cxTh = f =>
  f && typeof f.th === 'string' && f.th.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.th) ? f.th : '';
function cxFile(el, m) {
  const th = cxTh(m.file);
  if (!th) return;
  const ic = el.querySelector('.chfile .fic');
  if (!ic || ic.classList.contains('vth')) return;
  ic.classList.add('vth');
  ic.innerHTML = `<img src="${th}" alt=""><span>${ico('play')}</span>`;
}
/* опросы, списки дел и новости */
function msgsPolls() {
  const box = $('chm');
  if (!box) return;
  for (const m of SOC.msgs) {
    const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    if (m.file && m.file.mid) {
      cxFile(el, m);
      continue;
    }
    const h = cxHtml(m, 'dm');
    if (!h || el._cx === h) continue;
    const tx = el.querySelector('.chtx,.cxc');
    if (tx) {
      el._cx = h;
      tx.outerHTML = h;
      el.classList.add('cxw');
      el.classList.remove('bare');
    }
  }
}
/* опросы, списки дел и новости */
function svExtraPolls(box, list) {
  for (const m of list || []) {
    const el = box.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    if (m.file && m.file.mid) {
      cxFile(el, m);
      continue;
    }
    const h = cxHtml(m, 'sv');
    if (!h) continue;
    const tx = el.querySelector('.svtx,.cxc');
    if (tx) {
      tx.outerHTML = h;
      el.classList.add('cxw');
    }
  }
}
/* в личном чате голоса живут на чате: рисуем заново, когда меняются */
let cxPv = '';
setInterval(() => {
  if (!SOC.open || !$('chm')) return;
  const k = JSON.stringify((SOC.chats[SOC.open] || {}).pv || {});
  if (k !== cxPv) {
    cxPv = k;
    msgsDraw();
  }
}, 700);

/* #голосование и галочки */
function cxMsg(mid, w) {
  return w === 'dm' ? SOC.msgs.find(x => x.id === mid) : [...(SV.msgs || [])].find(x => x.id === mid);
}
async function cxSet(mid, w, P, val) {
  const me = cxMe(w);
  if (!me) return;
  if (w === 'dm') {
    const id = SOC.open,
      c = SOC.chats[id];
    if (!id || !c) return;
    c.pv = c.pv || {};
    c.pv[mid] = Object.assign({}, c.pv[mid], { [me]: val });
    msgsDraw();
    try {
      await FB.db
        .collection('chats')
        .doc(id)
        .update({ ['pv.' + mid + '.' + me]: val });
    } catch (e) {
      toast(tr('Couldn’t reach Google. Check the internet and try again.'));
    }
    return;
  }
  const m = cxMsg(mid, w);
  if (!m) return;
  const cur = String((m.rx || {})[me] || '')
    .split(',')
    .filter(x => x && !(x[0] === P && /^[pc][a-t]*$/.test(x)));
  if (val) cur.push(P + val);
  const s = cur.join(',');
  if (s.length > 60) {
    toast(tr('Too many reactions on this message: remove one and try again'));
    return;
  }
  m.rx = Object.assign({}, m.rx, { [me]: s });
  svMsgs();
  try {
    await svMsgRef(mid).update({ ['rx.' + me]: s });
  } catch (e) {
    svErr(e);
  }
}
/* реакции в группах сохраняют метки голосов рядом с собой */
async function svRx(id, e) {
  const m = SV.msgs.find(x => x.id === id);
  if (!m) return;
  const all = String((m.rx || {})[SV.uid] || '')
      .split(',')
      .filter(Boolean),
    cur = all.filter(x => SVRX.includes(x)),
    rest = all.filter(x => !SVRX.includes(x)),
    i = cur.indexOf(e);
  i < 0 ? cur.push(e) : cur.splice(i, 1);
  if (i < 0) rxqAdd(e);
  const s = [...cur, ...rest].join(',');
  if (s.length > 60) {
    toast(tr('Too many reactions on this message: remove one and try again'));
    return;
  }
  try {
    await svMsgRef(id).update({ ['rx.' + SV.uid]: s });
  } catch (x) {
    svErr(x);
  }
}
document.addEventListener(
  'click',
  e => {
    const c = e.target.closest('.cxc');
    if (!c) return;
    const b = e.target.closest('[data-cxo],[data-cxun],[data-cxi],[data-cxrd]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const mid = c.dataset.cxm,
      w = c.dataset.cxw,
      m = cxMsg(mid, w),
      x = cxOf(m);
    if (!x) return;
    const me = cxMe(w);
    if (b.hasAttribute('data-cxrd')) {
      cxRead(m, w);
      return;
    }
    if (x.k === 'poll') {
      const n = x.d.o.length,
        V = cxVotes(m, w, 'p');
      let mine = cxIx(V[me], n);
      if (b.hasAttribute('data-cxun')) mine = [];
      else {
        const i = +b.dataset.cxo;
        if (x.d.m) mine = mine.includes(i) ? mine.filter(q => q !== i) : [...mine, i];
        else {
          if (mine.length === 1 && mine[0] === i) return;
          mine = [i];
        }
      }
      cxSet(
        mid,
        w,
        'p',
        mine
          .sort((a, b) => a - b)
          .map(i => CXL[i])
          .join('')
      );
      return;
    }
    if (x.k === 'cl' && b.hasAttribute('data-cxi')) {
      const n = x.d.i.length,
        V = cxVotes(m, w, 'c'),
        i = +b.dataset.cxi;
      let mine = cxIx(V[me], n);
      const others = Object.entries(V)
        .filter(([u]) => u !== me)
        .some(([, s]) => cxIx(s, n).includes(i));
      if (mine.includes(i)) mine = mine.filter(q => q !== i);
      else if (others) {
        toast(tr('Already ticked by someone else'));
        return;
      } else mine.push(i);
      cxSet(
        mid,
        w,
        'c',
        mine
          .sort((a, b) => a - b)
          .map(i => CXL[i])
          .join('')
      );
    }
  },
  true
);
/* весь выпуск, крупно */
vxDlg('cxv', 'News', '', true);
function cxRead(m, w) {
  const x = cxOf(m);
  if (!x || x.k !== 'news') return;
  $('cxvb').innerHTML = cxPaper(x.d, m.from, m.at, w, true);
  topLayer($('cxv'));
  showAnim($('cxv'));
}

/* #создание: «+» рядом с наклейками */
vxDlg('cxe', 'Poll', '');
const CXE = { w: '', k: '', ph: [] };
/* меню «+» у поля сообщения: опрос, список дел, новость; на сервере ещё «Отправить позже» */
function cxPlusMenu(w, b) {
  const r = b.getBoundingClientRect(),
    later = w === 'sv' && AUTH3().worker && SV.cid && svWrite(SV.cid);
  showMenu(r.left, r.top - 8, [
    { ic: 'eyeoff', l: tr('Spoiler'), f: () => splWrap(w) },
    { ic: 'vote', l: tr('Poll'), f: () => cxEdit(w, 'poll') },
    { ic: 'list', l: tr('Checklist'), f: () => cxEdit(w, 'cl') },
    { ic: 'image', l: tr('News post'), f: () => cxEdit(w, 'news') },
    ...(later ? [{ ic: 'timer', l: tr('Send later'), f: svLatNew }] : [])
  ]);
}
$('chstk').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="chplus" aria-label="${esc(tr('Poll, checklist or news'))}" title="${esc(tr('Poll, checklist or news'))}">${ico('plus')}</button>`
);
$('svstk').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="svplus" aria-label="${esc(tr('Poll, checklist or news'))}" title="${esc(tr('Poll, checklist or news'))}">${ico('plus')}</button>`
);
$('chplus').onclick = e => {
  e.stopPropagation();
  cxPlusMenu('dm', e.currentTarget);
};
$('svplus').onclick = e => {
  e.stopPropagation();
  cxPlusMenu('sv', e.currentTarget);
};
const cxRow = (ph, v, max) =>
  `<div class="cxrow"><input class="num txt" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(v || '')}" autocomplete="off"><button class="g" data-cxdel aria-label="${esc(tr('Remove'))}" title="${esc(tr('Remove'))}">${ico('x')}</button></div>`;
/* окно создания опроса, списка или новости */
function cxEdit(w, k) {
  if (w === 'dm' && !SOC.open) return;
  if (w === 'sv' && !SV.cid) return;
  CXE.w = w;
  CXE.k = k;
  CXE.ph = [];
  const D = $('cxe');
  D.querySelector('h2').textContent = tr(k === 'poll' ? 'New poll' : k === 'cl' ? 'New checklist' : 'News post');
  const B = $('cxeb'),
    poll = k === 'poll',
    Q = (l, max, opt) =>
      `<label class="fld"><span>${esc(tr(l))}</span><input id="cxq" class="num txt" maxlength="${max}" autocomplete="off"${opt ? ` placeholder="${esc(tr('Optional'))}"` : ''}></label>`,
    rows = () =>
      `<h4 class="cxh4">${esc(tr(poll ? 'Answers' : 'Items'))}</h4><div id="cxrows">${(poll ? [0, 1] : [0, 1, 2]).map(() => (poll ? cxRow(tr('Answer option'), '', 80) : cxRow(tr('Item'), '', 100))).join('')}</div><button class="tg" id="cxadd">${ico('plus')} ${esc(tr(poll ? 'Add an answer' : 'Add an item'))}</button>`;
  if (k !== 'news')
    B.innerHTML =
      (poll ? Q('Question', 200) : Q('Title', 120, 1)) +
      rows() +
      (poll
        ? vxSw('cxmul', false, 'Several answers', 'Everyone can pick more than one')
        : `<p class="hint">${esc(tr('Everyone in the chat can tick items off.'))}</p>`);
  else
    B.innerHTML = `<p class="hint">${esc(tr('Add up to three photos and some text: the chat gets it laid out like a newspaper.'))}</p><div id="cxphs"></div><button class="tg" id="cxpadd">${ico('image')} ${esc(tr('Add photos'))}</button><input type="file" id="cxpf" accept="image/*" multiple hidden>${Q('Headline', 120, 1)}<label class="fld"><span>${esc(tr('Text'))}</span><textarea id="cxtx" class="num txt" rows="6" maxlength="3000"></textarea></label>`;
  B.insertAdjacentHTML(
    'beforeend',
    `<div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="cxgo">${esc(tr('Send'))}</button></div>`
  );
  topLayer(D);
  showAnim(D);
  setTimeout(() => {
    const q = $('cxq');
    k === 'news' ? $('cxtx').focus() : q && q.focus();
  }, 60);
}
function cxPhDraw() {
  const P = $('cxphs');
  if (!P) return;
  P.innerHTML = CXE.ph
    .map(
      (p, i) =>
        `<span class="cxpht"><img src="${p}" alt=""><button class="g" data-cxpx="${i}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button></span>`
    )
    .join('');
  $('cxpadd').hidden = CXE.ph.length >= 3;
}
$('cxeb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'cxadd') {
    const R = $('cxrows'),
      max = CXE.k === 'poll' ? 10 : 20;
    if (R.children.length >= max) {
      toast(trf('Up to {n}', { n: max }));
      return;
    }
    R.insertAdjacentHTML('beforeend', CXE.k === 'poll' ? cxRow(tr('Answer option'), '', 80) : cxRow(tr('Item'), '', 100));
    R.lastElementChild.querySelector('input').focus();
    return;
  }
  if (b.hasAttribute('data-cxdel')) {
    const R = $('cxrows');
    if (R.children.length > (CXE.k === 'poll' ? 2 : 1)) b.parentElement.remove();
    else b.parentElement.querySelector('input').value = '';
    return;
  }
  if (b.id === 'cxmul') {
    const on = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', on);
    b.querySelector('.adsw').classList.toggle('on', on);
    return;
  }
  if (b.id === 'cxpadd') {
    $('cxpf').click();
    return;
  }
  if (b.hasAttribute('data-cxpx')) {
    CXE.ph.splice(+b.dataset.cxpx, 1);
    cxPhDraw();
    return;
  }
  if (b.id === 'cxgo') cxGo(b);
});
$('cxeb').addEventListener('change', async e => {
  if (e.target.id !== 'cxpf') return;
  const fs = [...e.target.files].filter(f => /^image\//.test(f.type));
  e.target.value = '';
  for (const f of fs) {
    if (CXE.ph.length >= 3) {
      toast(trf('Up to {n}', { n: 3 }));
      break;
    }
    const d = await imgShrink(f, 1280, 170000);
    if (d) CXE.ph.push(d);
    else toast(tr('This photo is too big'));
  }
  cxPhDraw();
});
$('cxeb').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.closest('#cxrows')) {
    e.preventDefault();
    $('cxadd').click();
  }
});
/* отправить созданное */
async function cxGo(b) {
  const k = CXE.k,
    w = CXE.w,
    q = ($('cxq') || {}).value || '',
    rows = [...document.querySelectorAll('#cxrows input')].map(i => i.value.trim()).filter(Boolean);
  let o, text;
  if (k === 'poll') {
    if (!q.trim()) {
      toast(tr('Write the question'));
      $('cxq').focus();
      return;
    }
    if (rows.length < 2) {
      toast(tr('Add at least two answers'));
      return;
    }
    o = { poll: cxPoll({ q: q.trim(), o: rows, m: $('cxmul').getAttribute('aria-checked') === 'true' }) };
    text = '📊 ' + o.poll.q;
  } else if (k === 'cl') {
    if (!rows.length) {
      toast(tr('Add at least one item'));
      return;
    }
    o = { cl: cxList({ t: q.trim(), i: rows }) };
    text = '☑️ ' + (o.cl.t || o.cl.i[0]);
  } else {
    const tx = $('cxtx').value.trim();
    if (!tx && !CXE.ph.length) {
      toast(tr('Add a photo or some text'));
      return;
    }
    o = { news: cxNews({ h: q.trim(), b: tx, p: CXE.ph }) };
    text = '📰 ' + (cxHead(o.news) || tr('News'));
  }
  text = text.slice(0, 200);
  b.disabled = true;
  let ok = false;
  try {
    if (w === 'dm') ok = await msgSend({ text, ...o });
    else ok = await svSend({ text, file: { n: '', size: 0, type: '', ...o } });
  } finally {
    b.disabled = false;
  }
  if (ok) vxHide('cxe');
}

/* #видео, отправленное в чат, несёт маленький кадр */
async function vidFrame(file, W) {
  return new Promise(res => {
    const v = document.createElement('video'),
      u = URL.createObjectURL(file);
    let done = false,
      tries = 0;
    const end = r => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      try {
        v.removeAttribute('src');
        v.load();
      } catch (e) {}
      URL.revokeObjectURL(u);
      res(r);
    };
    const tm = setTimeout(() => end(null), 9000);
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.onloadedmetadata = () => {
      const d = isFinite(v.duration) ? v.duration : 0;
      v.currentTime = d ? Math.min(d * 0.1, 3) : 0.1;
    };
    v.onseeked = () => {
      try {
        const s = Math.min(1, W / Math.max(v.videoWidth || 1, v.videoHeight || 1)),
          c = document.createElement('canvas');
        c.width = Math.max(1, Math.round((v.videoWidth || W) * s));
        c.height = Math.max(1, Math.round((v.videoHeight || W) * s));
        const x = c.getContext('2d');
        x.drawImage(v, 0, 0, c.width, c.height);
        const px = x.getImageData(0, 0, c.width, c.height).data;
        let sum = 0;
        for (let i = 0; i < px.length; i += 64) sum += px[i] + px[i + 1] + px[i + 2];
        const dark = sum / (px.length / 64) / 3 < 14;
        if (dark && tries++ < 2 && isFinite(v.duration) && v.duration > 1) {
          v.currentTime = Math.min(v.duration * (tries === 1 ? 0.3 : 0.55), v.duration - 0.1);
          return;
        }
        end(c);
      } catch (e) {
        end(null);
      }
    };
    v.onerror = () => end(null);
    v.src = u;
  });
}
const isVid = f => !!f && (/^video\//.test(f.type || '') || VIDX.test(f.name || ''));
const CXV = { f: null, p: null };
document.addEventListener(
  'change',
  e => {
    const t = e.target;
    if (!t || !['chff', 'svff'].includes(t.id)) return;
    const f = t.files && t.files[0];
    if (isVid(f)) {
      CXV.f = f;
      CXV.p = vidFrame(f, 320)
        .then(c => (c ? c.toDataURL('image/jpeg', 0.7) : ''))
        .catch(() => '');
    }
  },
  true
);
const cxWithTh = async o => {
  if (o && o.file && o.file.mid && CXV.f && o.file.n === String(CXV.f.name).slice(0, 120) && o.file.size === CXV.f.size) {
    const th = await CXV.p;
    CXV.f = null;
    if (th && th.length < 60000) o = { ...o, file: { ...o.file, th } };
  }
  return o;
};
/* ждать ли кадр: он нужен только видео */
const cxNeedTh = o => !!(o.file && o.file.mid && CXV.f);
/* #любимые треки в профиле: VIP 3, Premium 4, Legend 5, основатель — сколько угодно. Это та же карточка, что «Поделиться в чате»: трек из интернета играет по ссылке, свой файл — с устройства хозяина */
const PINN = { vip: 3, prem: 4, leg: 5 };
const pinLim = () => (isFounder() ? Infinity : PINN[tierOf(myMod())] || 0);
const pinClean = k => {
  const x = trkClean(k);
  x.c = typeof (k && k.c) === 'string' && k.c.length < 9000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(k.c) ? k.c : '';
  return x;
};
const pinsOf = d =>
  (Array.isArray(d && d.pins) ? d.pins : [])
    .slice(0, 60)
    .map(pinClean)
    .filter(k => k.t && (k.k === 'url' ? k.u : k.k === 'p2p' ? k.h && k.i : false));
const pinIs = (k, t) =>
  k.k === 'p2p'
    ? k.h === SH.id && k.i === String(t.id)
    : !!k.u && k.u === ((typeof plSrc === 'function' && plSrc(t)) || t.stream || '');
const pinHas = t => pinsOf(prof).some(k => pinIs(k, t));
async function pinToggle(t) {
  if (!myUid() || !fbOn()) {
    toast(tr('Sign in with Google or e-mail to chat with friends'));
    return;
  }
  const L = pinsOf(prof);
  if (pinHas(t)) {
    prof.pins = L.filter(k => !pinIs(k, t));
    profSave();
    toast(tr('Unpinned from your profile'));
    pinRedraw();
    return;
  }
  const n = pinLim();
  if (!n) {
    toast(tr('Pinning tracks to your profile comes with VIP (3), Premium (4) and Legend (5).'));
    return;
  }
  if (L.length >= n) {
    toast(trf('You can pin up to {n} tracks. Unpin one first.', { n }));
    return;
  }
  const k = await shCard(t, false);
  if (!k) return;
  k.c = await pinCover(t.cover);
  prof.pins = [...L, k];
  profSave();
  toast(tr('Pinned to your profile'));
  pinRedraw();
}
/* трек библиотеки, который закреплён. Файл добавили заново — находим его по названию и исполнителю */
const pinTrack = k =>
  tracks.find(t => pinIs(k, t)) || tracks.find(t => norm(t.name) === norm(k.t) && norm(t.artist || '') === norm(k.a));
/* правая кнопка на своём закреплённом треке */
function pinMenu(i) {
  const k = pinsOf(prof)[i];
  return [
    { ic: 'redo', l: tr('Update'), f: () => pinRefresh(k) },
    { ic: 'pin', l: tr('Unpin from profile'), f: () => pinDrop(k) }
  ];
}
/* взять из библиотеки новые обложку, название, исполнителя и длину. Место трека в списке не меняется */
async function pinRefresh(k) {
  const t = pinTrack(k);
  if (!t) {
    toast(tr('This track is not in your library'));
    return;
  }
  const n = await shCard(t, false);
  if (!n) return;
  /* обложка есть, но не прочиталась (нет сети) — остаётся прежняя */
  n.c = (await pinCover(t.cover)) || (t.cover ? k.c : '');
  /* пока готовилась обложка, список могли поменять: ищем трек заново */
  const L = pinsOf(prof),
    i = L.findIndex(x => pinKey(x) === pinKey(k));
  if (i < 0) return;
  L[i] = n;
  prof.pins = L;
  profSave();
  pinRedraw();
  toast(tr('Updated on your profile'));
}
/* открепить от профиля */
function pinDrop(k) {
  prof.pins = pinsOf(prof).filter(x => pinKey(x) !== pinKey(k));
  profSave();
  pinRedraw();
  toast(tr('Unpinned from your profile'));
}
/* когда VIP кончается, закреплённое сверх нового предела уходит (первые остаются) */
setInterval(() => {
  if (!window.__modReady || !myUid() || !prof || !Array.isArray(prof.pins)) return;
  const n = pinLim();
  if (prof.pins.length > n) {
    prof.pins = prof.pins.slice(0, n);
    profSave();
    pinRedraw();
  }
}, 20000);
/* любимые треки под карточкой своего профиля: только на главной, не в редакторе и не на страницах настроек */
function pinRedraw() {
  const v = $('pview');
  if (v) {
    let b = $('ppins');
    if (!b) {
      const c = $('pcard');
      if (!c) return;
      c.insertAdjacentHTML('afterend', '<div id="ppins"></div>');
      b = $('ppins');
    }
    b.hidden = profEd || !!stPg;
    b.innerHTML = loggedIn() && fbOn() ? pinsHtml(pinsOf(prof), true, pinLim()) : '';
  }
}
/* любимые треки в чужом профиле. Данные чужие: если они испорчены, профиль всё равно откроется */
function pubPins() {
  try {
    const L = pinsOf(pubD);
    if (L.length) $('pubst').insertAdjacentHTML('afterend', `<div id="pubpins">${pinsHtml(L, false, L.length)}</div>`);
  } catch (e) {}
}
/* включить любимый трек из профиля */
async function pinPlay(k, card) {
  if (k.k === 'url') {
    queue = [
      { id: 'pin:' + k.u, name: k.t, artist: k.a, album: '', cover: k.c || null, stream: k.u, dur: k.d, size: 0, ct: 0, chat: 1 }
    ];
    uq = [];
    play(0);
    return;
  }
  const r = await trkGet(k, card);
  if (!r) return;
  if (r.own) {
    playNow(r.own);
    return;
  }
  queue = [
    {
      id: 'pin:' + k.h + ':' + k.i,
      name: k.t,
      artist: k.a,
      album: '',
      cover: k.c || null,
      stream: URL.createObjectURL(r.blob),
      dur: k.d,
      size: r.blob.size,
      ct: 0,
      chat: 1
    }
  ];
  uq = [];
  play(0);
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-pinp],[data-pinx]');
    if (!b) return;
    const own = !!b.closest('#ppins'),
      src = own ? prof : b.closest('#pubpins') ? pubD : null;
    if (!src) return;
    e.preventDefault();
    e.stopPropagation();
    const L = pinsOf(src);
    if (b.dataset.pinx !== undefined) {
      const k = L[+b.dataset.pinx];
      if (k) pinDrop(k);
      return;
    }
    const card = b.closest('.pinc');
    if (card && card.classList.contains('busy')) return;
    const k = L[+b.dataset.pinp];
    if (k) pinPlay(k, card);
  },
  true
);
/* магазин рассказывает, что даёт каждый уровень */
try {
  PERKS.vip.push('Pin 3 favourite tracks in your profile');
  PERKS.prem.push('Pin 4 favourite tracks in your profile');
  PERKS.leg.push('Pin 5 favourite tracks in your profile');
} catch (e) {}

/* #видео в библиотеке получает обложкой один из своих кадров */
putRaw = (f =>
  async function (meta, file) {
    if (meta && !meta.cover && file) {
      try {
        const c = await vidCover(file.orig || file);
        if (c) meta.cover = c;
      } catch (e) {}
    }
    return f.apply(this, arguments);
  })(putRaw);

/* #уведомления говорят, что случилось: «Вам звонят» или «Новые сообщения от …» */
/* x: { c: канал, men: 1 — упоминание }; по ним воркер сверяется с настройками уведомлений получателя */
async function pushTo(u, sid, k, x) {
  const A = AUTH3();
  k = k === 'call' ? 'call' : 'msg';
  const key = u + '|' + k;
  if (!A.worker || !A.vapid || (Date.now() - (pushLast[key] || 0) < 15000 && !(x && x.men))) return;
  pushLast[key] = Date.now();
  try {
    const t = await wkTok();
    if (t)
      await fetch(A.worker.replace(/\/$/, '') + '/push', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' },
        body: JSON.stringify({ to: u, k, ...(sid ? { sid } : {}), ...x })
      });
  } catch (e) {}
}
/* сервис-воркер показывает слова на языке человека: они лежат для него здесь */
let ntLast = '';
function ntSave() {
  const o = {
      call: tr('You are being called'),
      msg: tr('New messages from {name}'),
      dev: tr('Music is waiting for you'),
      any: tr('Something new in Voxelify'),
      /* «Не беспокоить»: push приходит без звука */
      q: ntQuiet()
    },
    s = JSON.stringify(o);
  if (s === ntLast || !('caches' in window)) return;
  ntLast = s;
  caches
    .open('voxelify-nt')
    .then(c => c.put(new URL('__nt', location.href).href, new Response(s, { headers: { 'content-type': 'application/json' } })))
    .catch(() => {});
}
setTimeout(ntSave, 3000);
setInterval(ntSave, 15000);
/* ключи, позволяющие уведомлению нести эти слова: добавляются к старым подпискам */
let pushFixed = false;
setInterval(async () => {
  if (pushFixed || !FB || !myUid() || !pushCan()) return;
  pushFixed = true;
  try {
    const g = await navigator.serviceWorker.getRegistration(),
      s = g && (await g.pushManager.getSubscription());
    if (!s) return;
    const j = s.toJSON(),
      K = j.keys || {};
    if (!K.p256dh || !K.auth) return;
    const R = FB.db.collection('push').doc(myUid()),
      d = await R.get(),
      l = (d.exists && d.data().subs) || [];
    const x = l.find(q => q.endpoint === s.endpoint);
    if (x && x.p256dh === K.p256dh && x.auth === K.auth) return;
    await R.set({
      subs: [...l.filter(q => q.endpoint !== s.endpoint), { endpoint: s.endpoint, p256dh: K.p256dh, auth: K.auth }].slice(-8)
    });
  } catch (e) {
    pushFixed = false;
  }
}, 10000);

/* #слово новичкам: сначала настройте приложение */
(function () {
  let seen = false;
  try {
    seen = localStorage.getItem('voxelify-setuphint') === '1';
  } catch (e) {}
  const at = $('tbar') || $('tabs');
  if (seen || !at) return;
  at.insertAdjacentHTML(
    'beforebegin',
    `<div id="setuphint" role="note"><span>${ico('gear')}</span><p>${esc(tr('To start using the app, we recommend setting it up first!'))}</p><button class="tg on" id="setupgo">${esc(tr('Set up'))}</button><button class="g" id="setupx" aria-label="${esc(tr('Close'))}" title="${esc(tr('Close'))}">${ico('x')}</button></div>`
  );
  const off = () => {
    try {
      localStorage.setItem('voxelify-setuphint', '1');
    } catch (e) {}
    const h = $('setuphint');
    if (h) h.remove();
  };
  $('setupgo').onclick = () => {
    off();
    stOpen('');
  };
  $('setupx').onclick = off;
})();
