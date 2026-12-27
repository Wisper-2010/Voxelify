/* ─── Плейлисты с друзьями, удаление сообщений, мелкие улучшения ─── */
/* #плейлисты с друзьями: владелец зовёт друзей (до 20), все добавляют и убирают треки из интернета, изменения видны сразу. Хранятся только ссылки, никогда не файлы */
const FPL = { L: null, t: 0, un: null, cur: null };
const fplRef = id => FB.db.collection('cpl').doc(id),
  fplU = u => typeof u === 'string' && /^https:\/\//.test(u) && u.length <= 500;
const fplItem = t =>
  t && fplU(t.stream)
    ? {
        t: String(t.name || t.title || '').slice(0, 120),
        a: String(t.artist || '').slice(0, 80),
        u: t.stream,
        c: typeof t.cover === 'string' && /^https:\/\//.test(t.cover) && t.cover.length <= 500 ? t.cover : '',
        by: myUid(),
        at: Date.now()
      }
    : null;
async function fplLoad(force) {
  const u = myUid();
  if (!fbOn() || !u) return [];
  if (!force && FPL.L && Date.now() - FPL.t < 60000) return FPL.L;
  try {
    if (!FB) await fbInit();
    const q = await FB.db.collection('cpl').where('mem', 'array-contains', u).limit(50).get();
    FPL.L = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.up || b.at || 0) - (a.up || a.at || 0));
    FPL.t = Date.now();
  } catch (e) {
    FPL.L = FPL.L || [];
  }
  return FPL.L;
}
const fplCard = p => {
  const c = (p.tr || []).find(x => x.c);
  return `<button class="albc" data-fpl="${esc(p.id)}"><div class="acw"><span class="ac fplc">${c ? `<img src="${esc(c.c)}" alt="" loading="lazy">` : ico('users')}</span></div><b>${esc(p.n)}</b><small>${esc(cntT((p.tr || []).length) + ' · ' + trf('{n} people', { n: (p.mem || []).length }))}</small></button>`;
};
/* вкладка альбомов: ряд таких под моими */
const drawPlFP = drawPl;
drawPl = function () {
  drawPlFP.apply(this, arguments);
  if (!fbOn() || !myUid() || $('q').value.trim()) return;
  const L = $('list');
  const h = `<h3 class="shh">${esc(tr('Playlists with friends'))}</h3><div class="albg fplg" id="fplg"><button class="albc fplnew" id="fplnew"><div class="acw"><span class="ac fplc">${ico('plus')}</span></div><b>${esc(tr('New playlist with friends'))}</b><small>${esc(tr('Everyone adds tracks'))}</small></button>${(FPL.L || []).map(fplCard).join('')}</div>`;
  const at = L.querySelector('.shh:nth-of-type(2)');
  if (at) at.insertAdjacentHTML('beforebegin', h);
  else L.insertAdjacentHTML('beforeend', h);
  fplLoad().then(P => {
    const g = $('fplg');
    if (!g) return;
    g.querySelectorAll('[data-fpl]').forEach(b => b.remove());
    g.insertAdjacentHTML('beforeend', P.map(fplCard).join(''));
  });
};
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('#fplnew,[data-fpl]');
    if (!b || !b.closest('#fplg')) return;
    e.stopPropagation();
    if (b.id === 'fplnew') fplNew();
    else fplOpen(b.dataset.fpl);
  },
  true
);
function fplNew() {
  vxq2Open(
    'New playlist with friends',
    `<label class="fld"><span>${esc(tr('Name'))}</span><input id="fpln" class="num txt" maxlength="60" autocomplete="off"></label><p class="hint">${esc(tr('Then invite friends: everyone in it can add and remove online tracks (Audius, Internet Archive).'))}</p><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="fplok">${esc(tr('Create'))}</button></div>`
  );
  $('fpln').focus();
  $('fplok').onclick = async () => {
    const n = $('fpln').value.trim().slice(0, 60),
      u = myUid();
    if (!n || !u) return;
    $('fplok').disabled = true;
    const o = { n, own: u, mem: [u], tr: [], at: Date.now(), up: Date.now() };
    try {
      if (!FB) await fbInit();
      const r = FB.db.collection('cpl').doc();
      await r.set(o);
      FPL.L = [{ id: r.id, ...o }, ...(FPL.L || [])];
      vxHide('vxq2');
      if (tab === 'pl' && !plOpen) draw();
      setTimeout(() => fplOpen(r.id), 300);
    } catch (e) {
      svErr(e);
      $('fplok').disabled = false;
    }
  };
}
/* один плейлист: живой, пока открыт */
function fplOpen(id) {
  if (!FB) return;
  if (FPL.un) {
    FPL.un();
    FPL.un = null;
  }
  FPL.cur = null;
  vxq2Open('Playlist with friends', '<div class="tgwait"><span class="spin"></span></div>', true);
  FPL.un = fplRef(id).onSnapshot(
    s => {
      if (!s.exists) {
        vxHide('vxq2');
        FPL.L = (FPL.L || []).filter(p => p.id !== id);
        return;
      }
      FPL.cur = { id, ...s.data() };
      const i = (FPL.L || []).findIndex(p => p.id === id);
      if (i >= 0) FPL.L[i] = FPL.cur;
      fplDraw();
    },
    () => {
      $('vxq2b').innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
    }
  );
  $('vxq2').addEventListener(
    'vxclose',
    () => {
      if (FPL.un) {
        FPL.un();
        FPL.un = null;
      }
      FPL.cur = null;
      if (tab === 'pl' && !plOpen) draw();
    },
    { once: true }
  );
}
const fplName = async u => {
  const d = await userGet(u);
  return d ? d.name || d.handle || '…' : '…';
};
async function fplDraw() {
  const p = FPL.cur,
    B = $('vxq2b');
  if (!p || !B) return;
  const me = myUid(),
    own = p.own === me,
    T = (p.tr || []).filter(x => x && fplU(x.u)),
    N = {};
  await Promise.all([...new Set([...(p.mem || []), ...T.map(x => x.by)])].map(async u => (N[u] = await fplName(u))));
  if (FPL.cur !== p) return;
  $('vxq2').querySelector('h2').textContent = p.n;
  B.innerHTML = `<div class="rb wrap fplb"><button class="tg on" data-fpa="play"${T.length ? '' : ' disabled'}>${ico('play')} ${esc(tr('Play'))}</button><button class="tg" data-fpa="add">${ico('plus')} ${esc(tr('Add what plays now'))}</button>${own ? `<button class="tg" data-fpa="inv">${ico('users')} ${esc(tr('Invite friends'))}</button><button class="tg" data-fpa="ren">${ico('edit')} ${esc(tr('Rename'))}</button><button class="tg danger" data-fpa="del">${ico('trash')} ${esc(tr('Delete'))}</button>` : `<button class="tg danger" data-fpa="leave">${esc(tr('Leave'))}</button>`}</div>
 <p class="hint fplm">${ico('users')} ${esc((p.mem || []).map(u => N[u] + (u === p.own ? ' ★' : '')).join(', '))}</p>
 <div class="svml fpll">${T.map((x, i) => `<div class="svplr"><button class="svplp fplr" data-fpi="${i}">${x.c ? `<img src="${esc(x.c)}" alt="" loading="lazy">` : `<span class="fplnc">${ico('note')}</span>`}<span><b>${esc(x.t || '…')}</b><small>${esc([x.a, trf('added by {n}', { n: N[x.by] || '…' })].filter(Boolean).join(' · '))}</small></span></button><button class="g" data-fpx="${i}" aria-label="${esc(tr('Remove'))}" title="${esc(tr('Remove'))}">${ico('x')}</button></div>`).join('') || `<p class="hint">${esc(tr('Empty. Play an online track (Audius, Internet Archive) and add it here.'))}</p>`}</div>`;
  B.onclick = async e => {
    const b = e.target.closest('[data-fpa],[data-fpi],[data-fpx]');
    if (!b) return;
    const R = fplRef(p.id);
    if (b.dataset.fpi !== undefined) fplPlay(T, +b.dataset.fpi);
    else if (b.dataset.fpx !== undefined) {
      const x = T[+b.dataset.fpx];
      if (x)
        try {
          await R.update({ tr: firebase.firestore.FieldValue.arrayRemove(x), up: Date.now() });
        } catch (er) {
          svErr(er);
        }
    } else {
      const a = b.dataset.fpa;
      if (a === 'play') fplPlay(T, 0);
      else if (a === 'add') fplAdd(p.id, queue[idx]);
      else if (a === 'inv') fplInv(p);
      else if (a === 'ren') fplRen(p);
      else if (a === 'del')
        ask(
          'Delete this playlist for everyone?',
          async () => {
            try {
              await R.delete();
              FPL.L = (FPL.L || []).filter(q => q.id !== p.id);
              vxHide('vxq2');
            } catch (er) {
              svErr(er);
            }
          },
          'Delete',
          true
        );
      else if (a === 'leave')
        ask(
          'Leave this playlist?',
          async () => {
            try {
              if (FPL.un) {
                FPL.un();
                FPL.un = null;
              }
              await R.update({ mem: firebase.firestore.FieldValue.arrayRemove(me) });
              FPL.L = (FPL.L || []).filter(q => q.id !== p.id);
              vxHide('vxq2');
            } catch (er) {
              svErr(er);
            }
          },
          'Leave',
          true
        );
    }
  };
}
function fplRen(p) {
  if (FPL.un) {
    FPL.un();
    FPL.un = null;
  }
  const back = () => fplOpen(p.id);
  vxq2Open(
    'Rename',
    `<input id="fplrn" class="num txt" maxlength="60" autocomplete="off" value="${esc(p.n)}" aria-label="${esc(tr('Name'))}"><div class="set-actions"><button class="cancel" id="fplrbk">${esc(tr('Back'))}</button><button id="fplrok">${esc(tr('Save'))}</button></div>`
  );
  $('fplrn').focus();
  $('fplrbk').onclick = back;
  $('fplrok').onclick = async () => {
    const v = $('fplrn').value.trim().slice(0, 60);
    if (!v) return;
    $('fplrok').disabled = true;
    try {
      if (v !== p.n) await fplRef(p.id).update({ n: v });
      back();
    } catch (e) {
      svErr(e);
      $('fplrok').disabled = false;
    }
  };
}
function fplPlay(T, i) {
  if (!T.length) return;
  queue = T.map((x, k) => ({
    id: 'fp:' + k + ':' + x.at,
    name: x.t,
    artist: x.a || '',
    album: '',
    cover: x.c || null,
    stream: x.u,
    dur: 0,
    size: 0,
    ct: 0,
    remote: 1
  }));
  uq = [];
  play(i || 0);
}
/* добавить в него трек */
async function fplAdd(id, t) {
  const it = fplItem(t);
  if (!it) {
    toast(tr('Only online tracks can be added (Audius, Internet Archive)'));
    return;
  }
  const p = FPL.cur && FPL.cur.id === id ? FPL.cur : (FPL.L || []).find(q => q.id === id);
  if (p && (p.tr || []).some(x => x.u === it.u)) {
    toast(tr('Already in the playlist'));
    return;
  }
  if (p && (p.tr || []).length >= 200) {
    toast(trf('Up to {n} tracks', { n: 200 }));
    return;
  }
  try {
    await fplRef(id).update({ tr: firebase.firestore.FieldValue.arrayUnion(it), up: Date.now() });
    toast(tr('Added'));
  } catch (e) {
    svErr(e);
  }
}
/* приглашение: владелец отмечает друзей, плейлист появляется у них в альбомах */
async function fplInv(p) {
  const me = myUid();
  if (FB && SOC.uid !== me) socStart();
  const back = () => fplOpen(p.id);
  const fr = Object.entries(SOC.fr || {})
    .filter(([, f]) => f.st === 'ok')
    .map(([id]) => pairOther(id, me));
  if (FPL.un) {
    FPL.un();
    FPL.un = null;
  }
  if (!fr.length) {
    vxq2Open(
      'Invite friends',
      `<p class="hint">${esc(tr('Add friends first'))}</p><div class="set-actions"><button id="fplbk0">${esc(tr('Back'))}</button></div>`
    );
    $('fplbk0').onclick = back;
    return;
  }
  const N = {};
  await Promise.all(fr.map(async u => (N[u] = await fplName(u))));
  const on = new Set(p.mem || []);
  vxq2Open(
    'Invite friends',
    fr
      .map(
        u =>
          `<button class="adcr" data-fpu="${esc(u)}" role="switch" aria-checked="${on.has(u)}"><span><b>${esc(N[u])}</b></span><i class="adsw${on.has(u) ? ' on' : ''}"></i></button>`
      )
      .join('') +
      `<div class="set-actions"><button class="cancel" id="fplbk">${esc(tr('Back'))}</button><button id="fplsv">${esc(tr('Save'))}</button></div>`
  );
  $('vxq2b').onclick = e => {
    const b = e.target.closest('[data-fpu]');
    if (!b) return;
    const u = b.dataset.fpu,
      v = !on.has(u);
    if (v && on.size >= 20) {
      toast(trf('Up to {n} people', { n: 20 }));
      return;
    }
    v ? on.add(u) : on.delete(u);
    b.setAttribute('aria-checked', v);
    b.querySelector('.adsw').classList.toggle('on', v);
  };
  $('fplbk').onclick = back;
  $('fplsv').onclick = async () => {
    on.add(p.own);
    $('fplsv').disabled = true;
    try {
      await fplRef(p.id).update({ mem: [p.own, ...[...on].filter(u => u !== p.own)].slice(0, 20) });
      toast(tr('Saved'));
      back();
    } catch (e) {
      svErr(e);
      $('fplsv').disabled = false;
    }
  };
}
/* меню трека: добавить в один из них */
function fplPick(t) {
  const it = fplItem(t);
  if (!it) {
    toast(tr('Only online tracks can be added (Audius, Internet Archive)'));
    return;
  }
  vxq2Open('Add to a playlist with friends', '<div class="tgwait"><span class="spin"></span></div>');
  fplLoad(true).then(P => {
    const B = $('vxq2b');
    if (!B) return;
    B.innerHTML =
      (P.length
        ? P.map(
            p =>
              `<button class="adcr" data-fpp="${esc(p.id)}"><span><b>${esc(p.n)}</b><small>${esc(cntT((p.tr || []).length))}</small></span>${ico('plus')}</button>`
          ).join('')
        : `<p class="hint">${esc(tr('No playlists with friends yet. Make one in the albums tab.'))}</p>`) +
      `<div class="set-actions"><button data-vxx>${esc(tr('Close'))}</button></div>`;
    B.onclick = async e => {
      const b = e.target.closest('[data-fpp]');
      if (!b) return;
      vxHide('vxq2');
      await fplAdd(b.dataset.fpp, t);
    };
  });
}
/* пункт «В плейлист с друзьями»: только для треков из интернета */
const fplItems = t =>
  fbOn() && myUid() && fplItem(t) ? [{ ic: 'users', l: tr('Add to a playlist with friends'), f: () => fplPick(t) }] : [];
/* #удаление сообщения сначала спрашивает: маленькое облачко у места клика с «Удалить» на виду */
/* где нажали в последний раз */
let DLPT = [0, 0];
document.addEventListener(
  'pointerdown',
  e => {
    DLPT = [e.clientX, e.clientY];
  },
  true
);
function delPop(x, y, fn) {
  let p = $('dlpop');
  if (p) p.remove();
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="dlpop" role="alertdialog" aria-label="${esc(tr('Delete the message?'))}"><b>${esc(tr('Delete the message?'))}</b><div><button class="cancel" id="dlno">${esc(tr('Cancel'))}</button><button class="danger" id="dlyes">${ico('trash')} ${esc(tr('Delete'))}</button></div></div>`
  );
  p = $('dlpop');
  const r = p.getBoundingClientRect(),
    W = innerWidth,
    H = innerHeight;
  p.style.left = Math.max(8, Math.min(W - r.width - 8, x - r.width / 2)) + 'px';
  p.style.top = Math.max(8, Math.min(H - r.height - 8, y - r.height - 12)) + 'px';
  const close = () => {
      p.remove();
      document.removeEventListener('pointerdown', out, true);
      document.removeEventListener('keydown', key, true);
    },
    out = e => {
      if (!p.contains(e.target)) close();
    },
    key = e => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        close();
        fn();
      }
    };
  setTimeout(() => {
    document.addEventListener('pointerdown', out, true);
    document.addEventListener('keydown', key, true);
  }, 0);
  $('dlno').onclick = close;
  $('dlyes').onclick = () => {
    close();
    fn();
  };
  $('dlyes').focus();
}
/* спросить у места клика, точно ли удалить сообщение */
const delAsk = fn => delPop(DLPT[0], DLPT[1], fn);
/* маленькая корзина на моих сообщениях в личных чатах */
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-msgdel]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const id = b.dataset.msgdel;
    delPop(e.clientX, e.clientY, () => msgDel(id));
  },
  true
);
/* #колонку каналов можно расширить или сузить за край; ширина помнится на устройстве */
{
  const D = $('svd'),
    K = 'voxelify-svcw',
    lim = w => Math.max(180, Math.min(520, Math.round(w)));
  const w0 = +libR(K, 0);
  if (w0) D.style.setProperty('--svcw', lim(w0) + 'px');
  D.insertAdjacentHTML('beforeend', '<div id="svgrip" role="separator" aria-orientation="vertical" tabindex="0"></div>');
  const G = $('svgrip');
  G.title = tr('Drag to change the width. Double-click: back to normal');
  G.setAttribute('aria-label', G.title);
  const cur = () => parseFloat(getComputedStyle(D).getPropertyValue('--svcw')) || 240,
    set = w => {
      w = lim(w);
      D.style.setProperty('--svcw', w + 'px');
      return w;
    };
  G.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    G.setPointerCapture(e.pointerId);
    G.classList.add('on');
    D.classList.add('svrs');
    const x0 = e.clientX,
      w = cur();
    const mv = ev => set(w + (document.dir === 'rtl' ? x0 - ev.clientX : ev.clientX - x0)),
      up = () => {
        G.removeEventListener('pointermove', mv);
        G.removeEventListener('pointerup', up);
        G.removeEventListener('pointercancel', up);
        G.classList.remove('on');
        D.classList.remove('svrs');
        libW(K, cur());
      };
    G.addEventListener('pointermove', mv);
    G.addEventListener('pointerup', up);
    G.addEventListener('pointercancel', up);
  });
  G.addEventListener('dblclick', () => {
    D.style.removeProperty('--svcw');
    libW(K, 0);
  });
  G.addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0;
    if (!d) return;
    e.preventDefault();
    libW(K, set(cur() + (document.dir === 'rtl' ? -d : d)));
  });
}
/* #консоль основателя: отказанное изменение пробуется ещё раз со свежим ключом входа */
async function adcRun(f, msg) {
  if (ADC.busy || !adcOwner()) return;
  ADC.busy = true;
  const uid = ADC.uid;
  try {
    try {
      await f(uid);
    } catch (e) {
      if (!(e && e.code === 'permission-denied')) throw e;
      const u = FB && FB.auth && FB.auth.currentUser;
      if (!u || u.uid !== myUid()) throw { code: 'vx-owner' };
      try {
        await u.reload();
      } catch (x) {}
      await u.getIdToken(true);
      try {
        await f(uid);
      } catch (e2) {
        throw e2 && e2.code === 'permission-denied' ? { code: 'vx-owner' } : e2;
      }
    }
    delete USERC[uid];
    toast(tr(msg || 'Saved'));
  } catch (e) {
    if (e && e.code === 'vx-owner')
      toast(tr('The server didn’t confirm that this is the founder’s account. Sign out and sign in again.'));
    else adcErr(e);
  }
  ADC.busy = false;
  if (ADC.uid === uid) adcCard();
  else adcDraw();
}
/* #объяснения к настройкам живут в Настройки → Справка */
{
  for (const h of document.querySelectorAll('.hint'))
    if (!h.id && !h.closest('#pview') && h.textContent.trim()) h.classList.add('vxhh');
  const sec = h =>
    h.closest('.stpg')
      ? tr(STP[h.closest('.stpg').dataset.p][1])
      : h.closest('#pedit')
        ? tr('Edit profile')
        : ((h.closest('[role=dialog]') || document.body).querySelector('h2,h3') || { textContent: '' }).textContent.trim() ||
          'Voxelify';
  window.helpDraw = function () {
    const S = {},
      order = [];
    for (const h of document.querySelectorAll('.vxhh')) {
      if (h.classList.contains('appv') || h.hidden) continue;
      const f = h.closest('.fld');
      if (f && (f.hidden || f.classList.contains('wngone'))) continue;
      const tx = h.textContent.trim();
      if (!tx) continue;
      const g = sec(h),
        lab = f ? ((f.querySelector(':scope>span') || {}).textContent || '').trim().replace(/:$/, '') : '';
      if (!S[g]) {
        S[g] = [];
        order.push(g);
      }
      const L = S[g],
        z = L[L.length - 1];
      if (z && z.l === lab) {
        if (!z.t.includes(tx)) z.t.push(tx);
      } else L.push({ l: lab, t: [tx] });
    }
    const v = document.querySelector('.appv');
    $('phelp').innerHTML =
      '<div class="rb"><button class="tg" id="hlpgd">' +
      ico('book') +
      ' ' +
      esc(tr('Guide')) +
      '</button></div>' +
      order
        .map(
          g =>
            '<h3 class="sgh">' +
            esc(g) +
            '</h3>' +
            S[g]
              .map(
                x =>
                  '<div class="hlp">' +
                  (x.l ? '<b>' + esc(x.l) + '</b>' : '') +
                  x.t.map(t => '<p>' + esc(t) + '</p>').join('') +
                  '</div>'
              )
              .join('')
        )
        .join('') +
      (v ? '<p class="hlpv">' + esc(v.textContent) + '</p>' : '');
    $('hlpgd').onclick = gdOpen;
  };
}
/* #«Ничего не найдено» везде выглядит одинаково */
{
  const mark = root => {
    const nf = tr('Nothing found');
    if (!root || !root.querySelectorAll) return;
    const L =
      root.matches && root.matches('p,div,span,small')
        ? [root, ...root.querySelectorAll('p,div,span,small')]
        : root.querySelectorAll('p,div,span,small');
    for (const e of L) {
      if (e.classList.contains('vxnf') || ![...e.children].every(c => /^(svg|br|i)$/i.test(c.tagName))) continue;
      const t = e.textContent.trim().replace(/\.$/, '');
      if (t === nf && !e.closest('#phelp,.toast,#toast') && getComputedStyle(e, '::before').content === 'none')
        e.classList.add('vxnf');
    }
  };
  new MutationObserver(M => {
    for (const m of M)
      for (const n of m.addedNodes)
        if (n.nodeType === 1) mark(n);
        else if (n.nodeType === 3 && n.parentElement) mark(n.parentElement);
  }).observe(document.body, { childList: true, subtree: true });
  mark(document.body);
}
/* #у длинного списка кнопка «наверх» */
{
  const L = $('list');
  if (L) {
    document.body.insertAdjacentHTML('beforeend', '<button id="vxtop" type="button"></button>');
    const B = $('vxtop');
    B.innerHTML = ico('chev');
    B.title = tr('Back to top');
    B.setAttribute('aria-label', B.title);
    B.tabIndex = -1;
    let raf = 0;
    const upd = () => {
      raf = 0;
      const on = L.scrollTop > 900 && L.getClientRects().length > 0;
      B.classList.toggle('on', on);
      B.tabIndex = on ? 0 : -1;
    };
    L.addEventListener(
      'scroll',
      () => {
        if (!raf) raf = requestAnimationFrame(upd);
      },
      { passive: true }
    );
    B.onclick = () => {
      L.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      B.classList.remove('on');
    };
  }
}
/* #метка «изменено» и ||спойлеры|| в личных чатах */
function edTag(ts) {
  const d = new Date(+ts || 0),
    w = +ts > 1e12 ? d.toLocaleString(cfg.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  return `<em class="ched vxed"${w ? ` title="${esc(tr('edited'))} · ${esc(w)}"` : ''}>${ico('edit')}${esc(tr('edited'))}</em>`;
}
/* между палками может быть что угодно, даже несколько строк */
const SPLRX = /\|\|(?!\|)([\s\S]+?)\|\|/g,
  splMask = t => tmText(String(t == null ? '' : t).replace(SPLRX, (m, x) => '•'.repeat(Math.min(8, Math.max(3, x.length))))),
  /* сначала закрыть, потом укоротить: иначе у длинного спойлера отрежется конец и он откроется */
  splCut = (t, n) => splMask(t).slice(0, n),
  /* края спойлера в тексте сообщения: метки, а потом теги */
  splMark = t => t.replace(/[\u0001\u0002]/g, '').replace(SPLRX, '\u0001$1\u0002');
/* метки меняем на теги. Если спойлер начался внутри жирного или цитаты, а кончился снаружи, делим его на части: ни одна часть не должна остаться открытой */
function splTags(h) {
  const A = '<span class="svspl" tabindex="0" role="button">',
    Z = '</span>';
  let on = false,
    out = '',
    st = []; // теги, открытые внутри спойлера
  for (const p of h.split(/(<[^>]+>|[\u0001\u0002])/)) {
    if (p === '\u0001') {
      on = true;
      st = [];
      out += A;
    } else if (p === '\u0002') {
      const un = st
        .map(x => '</' + x.match(/^<(\w+)/)[1] + '>')
        .reverse()
        .join('');
      out += un + Z + st.join('');
      on = false;
    } else if (on && /^<\//.test(p)) out += st.pop() ? p : Z + p + A;
    else {
      if (on && /^<\w/.test(p) && !/^<br/.test(p)) st.push(p);
      out += p;
    }
  }
  return out.split(A + Z).join('');
}
if (!IC.eyeoff)
  IC.eyeoff =
    '<path d="M9.9 5.2A9.6 9.6 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-2.9 3.7M6.4 6.5A15.700 15.700 0 0 0 2.500 12S6 19 12 19a9.300 9.300 0 0 0 4.200-1M9.900 9.900a3 3 0 0 0 4.200 4.200M3 3l18 18"/>';
/* какие спойлеры я уже открыл: после перерисовки чата они остаются открытыми */
const SPLON = new Set();
const splKey = p => {
  const m = p.closest('[data-m],[data-mid]');
  return m ? (m.dataset.m || m.dataset.mid) + '/' + [...m.querySelectorAll('.svspl')].indexOf(p) + '/' + p.textContent : '';
};
function splOpen(p) {
  p.classList.add('on');
  const k = splKey(p);
  if (k) SPLON.add(k);
}
function splKeep(box) {
  if (box && SPLON.size) for (const p of box.querySelectorAll('.svspl:not(.on)')) if (SPLON.has(splKey(p))) p.classList.add('on');
}
/* «Спойлер» в меню «+»: закрыть палками выделенный текст или поставить их вокруг курсора */
function splWrap(w) {
  const i = $(w === 'sv' ? 'svt' : 'chmsg'),
    a = i.selectionStart,
    b = i.selectionEnd;
  i.focus();
  i.setRangeText('||' + i.value.slice(a, b) + '||', a, b, 'end');
  i.setSelectionRange(a + 2, b + 2);
  i.dispatchEvent(new Event('input', { bubbles: true }));
}
/* спойлеры */
function msgsSpoilers() {
  const box = $('chm');
  if (!box) return;
  for (const m of SOC.msgs || []) {
    const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    const q = el.querySelector(':scope>.chq>span');
    if (q && q.textContent.includes('||')) q.textContent = splMask(q.textContent);
    const tx = el.querySelector(':scope>.chtx');
    if (!tx || typeof m.text !== 'string' || !m.text.includes('||') || el._spl === m.text) continue;
    if (splMask(m.text) === m.text) continue;
    el._spl = m.text;
    tx.innerHTML = tmHtml(splTags(splMark(esc(m.text))));
  }
}
/* спойлеры внутри цитат */
function svMsgsSpoilers() {
  const L = $('svl');
  if (L)
    for (const q of L.querySelectorAll('.svq[data-svgo]')) {
      const t = q.lastChild;
      if (t && t.nodeType === 3 && t.data.includes('||')) t.data = splMask(t.data);
    }
  splKeep(L);
}
