/* ─── Вход по почте, роли, треки исполнителей, сообщество ─── */
/* ================= #Вход по почте, удаление данных, роли, треки исполнителей ================= */
/* #вход по почте и паролю (Firebase; почту нужно подтвердить по ссылке) */
var pendMail = null,
  pendLinkId = null;
const AUTHERR = {
  'auth/email-already-in-use': 'This e-mail already has an account. Press “Sign in”.',
  'auth/invalid-email': 'That doesn’t look like an e-mail address',
  'auth/weak-password': 'The password must have at least 6 characters',
  'auth/wrong-password': 'Wrong e-mail or password',
  'auth/invalid-credential': 'Wrong e-mail or password',
  'auth/invalid-login-credentials': 'Wrong e-mail or password',
  'auth/user-not-found': 'Wrong e-mail or password',
  'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
  'auth/network-request-failed': 'Couldn’t reach Google. Check the internet and try again.'
};
/* понятный текст вместо кода ошибки входа */
const authMsg = e => tr(AUTHERR[e && e.code] || 'Sign-in failed. Try again.');
const accDraw0 = accDraw;
accDraw = function () {
  const b = $('pacc');
  if (accView === 'email') {
    b.innerHTML = `<div class="acch"><span class="accic">${ico('mail')}</span><h3>${esc(tr('Sign in with e-mail'))}</h3><p>${esc(tr('New here? Type an e-mail and a password and press “Create account”. We will send a link to confirm the e-mail.'))}</p></div>
  <label class="fld"><span>${esc(tr('E-mail'))}</span><input id="pme" type="email" class="num txt" autocomplete="email" inputmode="email" spellcheck="false" autocapitalize="off"></label>
  <label class="fld"><span>${esc(tr('Password'))}</span><input id="pmp" type="password" class="num txt" autocomplete="current-password" minlength="6"></label>
  <small class="hint bad" id="pms"></small>
  <div class="set-actions"><button class="cancel" id="pmback">${esc(tr('Back'))}</button><button class="tg" id="pmnew">${esc(tr('Create account'))}</button><button id="pmin">${esc(tr('Sign in'))}</button></div>
  <button class="g linkb" id="pmfor">${esc(tr('Forgot your password?'))}</button>`;
    return;
  }
  if (accView === 'verify') {
    const em = (pendMail && pendMail.email) || '';
    b.innerHTML = `<div class="acch"><span class="accic">${ico('mail')}</span><h3>${esc(tr('Confirm your e-mail'))}</h3><p>${esc(trf('We sent a link to {email}. Open it (check the Spam folder too), then press “I confirmed”.', { email: em }))}</p></div>
  <small class="hint bad" id="pms"></small><div class="set-actions"><button class="cancel" id="pmback">${esc(tr('Back'))}</button><button class="tg" id="pmre">${esc(tr('Send again'))}</button><button id="pmok">${esc(tr('I confirmed'))}</button></div>`;
    return;
  }
  accDraw0();
  if (fbOn() && (accView === '' || accView === 'switch') && $('pgg')) {
    $('pgg').insertAdjacentHTML(
      'afterend',
      `<button class="tgbig mailb" id="pml">${ico('mail')} ${esc(tr('Sign in with e-mail'))}</button>`
    );
  }
};
/* вход или создание аккаунта по почте */
async function mailGo(kind) {
  const fb = await fbInit();
  if (!fb) return;
  const e = ($('pme').value || '').trim(),
    p = $('pmp').value || '',
    st = $('pms');
  st.textContent = '';
  if (kind === 'new' && !canMake()) return;
  try {
    sessionStorage.setItem('vx-gwant', '1');
    if (pendLinkId) sessionStorage.setItem('vx-glink', pendLinkId);
  } catch (x) {}
  try {
    if (kind === 'new') {
      const r = await fb.auth.createUserWithEmailAndPassword(e, p);
      try {
        await r.user.sendEmailVerification();
      } catch (x) {}
      pendMail = r.user;
      accView = 'verify';
      profDraw();
    } else {
      const r = await fb.auth.signInWithEmailAndPassword(e, p);
      if (!r.user.emailVerified) {
        pendMail = r.user;
        accView = 'verify';
        profDraw();
      }
    }
  } catch (x) {
    st.textContent = authMsg(x);
  }
}
async function mailConfirmed() {
  const fb = FB,
    u = fb && fb.auth.currentUser,
    st = $('pms');
  if (!u) {
    accView = 'email';
    profDraw();
    return;
  }
  try {
    await u.reload();
  } catch (x) {}
  const u2 = fb.auth.currentUser;
  if (!u2 || !u2.emailVerified) {
    st.textContent = tr('Not confirmed yet. Open the link from the letter first.');
    return;
  }
  try {
    await u2.getIdToken(true);
  } catch (x) {}
  try {
    sessionStorage.setItem('vx-gwant', '1');
    if (pendLinkId) sessionStorage.setItem('vx-glink', pendLinkId);
  } catch (x) {}
  pendLinkId = null;
  pendMail = null;
  accView = '';
  await fbUser(u2);
}
$('pacc').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'pml') {
    pendLinkId = null;
    accView = 'email';
    profDraw();
    setTimeout(() => {
      const i = $('pme');
      if (i) i.focus();
    }, 50);
  } else if (b.id === 'pmback') {
    if (accView === 'verify' && FB) FB.auth.signOut().catch(() => {});
    pendMail = null;
    accView = loggedIn() ? 'switch' : '';
    profDraw();
  } else if (b.id === 'pmin') mailGo('in');
  else if (b.id === 'pmnew') mailGo('new');
  else if (b.id === 'pmfor') {
    const em = ($('pme').value || '').trim();
    if (!em) {
      $('pms').textContent = tr('Type your e-mail first');
      return;
    }
    const fb = await fbInit();
    if (!fb) return;
    try {
      await fb.auth.sendPasswordResetEmail(em);
      toast(tr('We sent a link to reset the password'));
    } catch (x) {
      $('pms').textContent = authMsg(x);
    }
  } else if (b.id === 'pmre') {
    try {
      await FB.auth.currentUser.sendEmailVerification();
      toast(tr('Sent again'));
    } catch (x) {
      $('pms').textContent = authMsg(x);
    }
  } else if (b.id === 'pmok') mailConfirmed();
});
$('pacc').addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.target.id === 'pmp' || e.target.id === 'pme')) {
    e.preventDefault();
    mailGo('in');
  }
});
$('pslinkm').onclick = () => {
  pendLinkId = prof.id;
  accView = 'email';
  profDraw();
};

/* #«Удалить все данные»: непривязанные профили уходят вместе с ними; счёт созданных профилей остаётся */
$('delall').onclick = () => {
  const loose = ACC.list.filter(a => !a.google);
  const msg = loose.length
    ? trf(
        'Delete all data? Music, playlists, favorites, history and settings will be removed from this device. Profiles not linked to Google or e-mail ({list}) will be deleted forever. This cannot be undone.',
        { list: loose.map(a => '@' + a.handle).join(', ') }
      )
    : 'Delete all data? Music, playlists, favorites, history and settings will be removed from this device. This cannot be undone.';
  ask(
    msg,
    async () => {
      window.__wiping = true;
      try {
        a.pause();
      } catch (e) {}
      const keep = madeN();
      try {
        if (FB) await FB.auth.signOut();
      } catch (e) {}
      try {
        Object.keys(localStorage)
          .filter(k => /^vox/.test(k))
          .forEach(k => localStorage.removeItem(k));
        localStorage.setItem('voxelify-made', String(keep));
      } catch (e) {}
      try {
        if (db) db.close();
        await new Promise(r => {
          const q = indexedDB.deleteDatabase('voxellify');
          q.onsuccess = q.onerror = q.onblocked = () => r();
        });
      } catch (e) {}
      try {
        if ('caches' in window) await caches.delete('voxelify-share');
      } catch (e) {}
      location.reload();
    },
    'Delete',
    true
  );
};

const meLoad0 = meLoad;
meLoad = async function () {
  await meLoad0();
  const a = accCur();
  if (ADM === 'owner' && a && a.google && myMod().role !== 'owner') {
    try {
      await FB.db.collection('mod').doc(a.google.uid).set({ role: 'owner' }, { merge: true });
      MOD[a.google.uid] = { ...myMod(), role: 'owner' };
      if (!$('prof').hidden) profDraw();
    } catch (e) {}
  }
};
$('pubb').addEventListener('click', async e => {
  const b = e.target.closest('[data-adm="admin"]');
  if (!b || ADM !== 'owner') return;
  setTimeout(async () => {
    try {
      await FB.db
        .collection('mod')
        .doc(pubUid)
        .set({ role: pubAdm ? 'admin' : '' }, { merge: true });
      MOD[pubUid] = { ...(MOD[pubUid] || {}), role: pubAdm ? 'admin' : '' };
      pubDraw();
    } catch (x) {}
  }, 400);
});

/* #треки исполнителей: лежат в Audius, Internet Archive или по прямой https-ссылке, здесь только список */
const CTMAX = 30;
var ctMine = [],
  ctPub = [],
  ctFound = [],
  uplCov = '';
async function ctOf(uid) {
  const s = await FB.db.collection('tracks').where('uid', '==', uid).limit(60).get();
  return s.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (y.at || 0) - (x.at || 0));
}
const ctLists = { mine: () => ctMine, pub: () => ctPub, found: () => ctFound };
async function ctDel(list, id) {
  const t = list.find(x => x.id === id);
  if (!t) return;
  ask(
    'Delete this track from Voxelify? The file stays where it is hosted.',
    async () => {
      try {
        await FB.db.collection('tracks').doc(id).delete();
        const i = list.indexOf(t);
        if (i >= 0) list.splice(i, 1);
        toast(tr('Track deleted'));
        myTracksDraw();
        pubTracksDraw();
        ctSearch();
      } catch (e) {
        toast(tr('Not allowed.'));
      }
    },
    'Delete',
    true
  );
}
async function ctReport(list, id) {
  const me = accCur();
  if (!me || !me.google) {
    toast(tr('Sign in to report'));
    return;
  }
  const t = list.find(x => x.id === id);
  if (!t) return;
  const r = prompt(tr('What is wrong with this track? (for example: it is someone else’s song)'), '');
  if (r === null) return;
  try {
    await FB.db
      .collection('reports')
      .add({ tid: id, title: t.title, uid: t.uid, by: me.google.uid, reason: String(r).slice(0, 200), at: Date.now() });
    toast(tr('Thanks! The administration will look at it.'));
  } catch (e) {
    toast(tr('Couldn’t reach Google. Check the internet and try again.'));
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ctp],[data-ctd],[data-ctr],[data-ctu]');
  if (!b || (!ctLists[b.dataset.ctl || 'found'] && !b.dataset.ctu)) return;
  const L = ctLists[b.dataset.ctl] ? ctLists[b.dataset.ctl]() : [];
  if (b.dataset.ctp) ctPlay(L, b.dataset.ctp);
  else if (b.dataset.ctd) ctDel(L, b.dataset.ctd);
  else if (b.dataset.ctr) ctReport(L, b.dataset.ctr);
  else if (b.dataset.ctu) pubOpen(b.dataset.ctu);
});
/* «Мои треки» в своём профиле: подписчики, лайки и загруженная музыка */
async function myTracksDraw() {
  const box = $('pmyt'),
    me = accCur();
  if (!box) return;
  $('pmyth').hidden = box.hidden = !me || !me.google || !fbOn();
  if (box.hidden) return;
  try {
    if (!FB) await fbInit();
    ctMine = await ctOf(me.google.uid);
  } catch (e) {
    ctMine = [];
  }
  box.innerHTML =
    `<button class="tgbig" id="uplopen">${ico('upload')} ${esc(tr('Upload a track'))}</button>` +
    (ctMine.length
      ? ctMine.map(t => ctRow(t, { list: 'mine', del: 1 })).join('')
      : `<p class="hint">${esc(tr('Put your own music here: people will find it in the search and on your profile.'))}</p>`);
  /* числа над треками */
  let fol = 0;
  try {
    const d = await FB.db.collection('users').doc(me.google.uid).get();
    fol = d.exists ? +d.data().fol || 0 : 0;
  } catch (e) {}
  if (box.querySelector('.pstat')) return;
  const lk = ctMine.reduce((x, t) => x + (+t.likes || 0), 0);
  box.insertAdjacentHTML(
    'afterbegin',
    `<div class="pstat mine"><span><b>${nfmt(fol)}</b>${esc(tr('followers'))}</span><span><b>${nfmt(lk)}</b>${esc(tr('likes'))}</span><span><b>${ctMine.length}</b>${esc(tr('tracks'))}</span><button class="g" id="pmysh" aria-label="${esc(tr('Share'))}">${ico('share')}</button></div>`
  );
  $('pmysh').onclick = () => shareLink('u', me.handle, (me.name || me.handle) + ' · Voxelify');
  likeMark();
}
/* треки в чужом профиле */
async function pubTracksDraw() {
  const box = $('pubt'),
    uid = pubUid;
  if (!box || !uid) return;
  let L = [];
  try {
    L = await ctOf(uid);
  } catch (e) {}
  /* пока качалось, открыли другого человека */
  if (box !== $('pubt') || uid !== pubUid) return;
  ctPub = L;
  const me = accCur(),
    self = me && me.google && me.google.uid === uid;
  $('pubth').hidden = box.hidden = !L.length;
  box.innerHTML = L.map(t => ctRow(t, { list: 'pub', rep: !self, del: !!ADM || self })).join('');
  pubStatUpd();
  likeMark();
}
/* поиск: треки по названию рядом с людьми */
var ctT = 0,
  ctTok = 0;
function ctSearch() {
  clearTimeout(ctT);
  const q = $('q').value.trim().toLowerCase(),
    box = $('ctres');
  if (!fbOn() || q.length < 2 || q.startsWith('@') || tab === 'pl') {
    ctTok++;
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  ctT = setTimeout(async () => {
    const my = ++ctTok,
      fb = await fbInit();
    if (!fb || my !== ctTok) return;
    try {
      const s = await fb.db
        .collection('tracks')
        .orderBy('nl')
        .startAt(q)
        .endAt(q + '')
        .limit(10)
        .get();
      if (my !== ctTok) return;
      ctFound = s.docs.map(d => ({ id: d.id, ...d.data() }));
      box.hidden = !ctFound.length;
      box.innerHTML = ctFound.length
        ? `<h3 class="shh">${esc(tr('Tracks by users'))}</h3>` +
          ctFound.map(t => ctRow(t, { list: 'found', who: 1, rep: 1, del: !!ADM })).join('')
        : '';
    } catch (e) {
      box.hidden = true;
    }
  }, 420);
}
$('q').addEventListener('input', ctSearch);
/* загрузка */
function uplOpen() {
  const me = accCur();
  if (!me || !me.google) {
    toast(tr('Link Google or e-mail to your profile first (⋯ → Profile settings)'));
    return;
  }
  if (window.__modReady && myMod().ban) {
    toast(tr('Your account is banned'));
    return;
  }
  if (ctMine.length >= CTMAX) {
    toast(trf('Up to {n} tracks per profile', { n: CTMAX }));
    return;
  }
  uplCov = '';
  ['uplu', 'uplt', 'uplg'].forEach(i => ($(i).value = ''));
  $('uplok').checked = false;
  $('upls').textContent = '';
  $('uplcv').innerHTML = ico('image');
  showAnim($('upl'));
}
document.addEventListener('click', e => {
  if (e.target.closest('#uplopen')) uplOpen();
});
$('uplx').onclick = () => hideAnim($('upl'));
$('upl').onclick = e => {
  if (e.target === $('upl')) hideAnim($('upl'));
};
$('uplpick').onclick = () => $('uplf').click();
$('uplf').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const im = new Image(),
    u = URL.createObjectURL(f);
  im.onload = () => {
    const S = 240,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const m = Math.min(im.width, im.height);
    c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, S, S);
    URL.revokeObjectURL(u);
    uplCov = c.toDataURL('image/jpeg', 0.8);
    $('uplcv').innerHTML = `<img src="${uplCov}" alt="">`;
  };
  im.onerror = () => {
    URL.revokeObjectURL(u);
    toast(tr('Couldn’t open this picture'));
  };
  im.src = u;
};
function canPlay(url) {
  return new Promise(ok => {
    const x = new Audio();
    x.crossOrigin = 'anonymous';
    x.preload = 'metadata';
    let done = false;
    const fin = v => {
      if (done) return;
      done = true;
      clearTimeout(t);
      x.removeAttribute('src');
      try {
        x.load();
      } catch (e) {}
      ok(v);
    };
    const t = setTimeout(() => fin(0), 15000);
    x.onloadedmetadata = () => fin(x.duration || 1);
    x.onerror = () => fin(0);
    x.src = url;
  });
}
$('uplgo').onclick = async () => {
  const st = $('upls'),
    btn = $('uplgo');
  let url = $('uplu').value.trim(),
    title = $('uplt').value.trim().slice(0, 100),
    genre = $('uplg').value.trim().slice(0, 32),
    cov = uplCov;
  st.classList.add('bad');
  if (!/^https:\/\/\S+$/i.test(url)) {
    st.textContent = tr('Paste an https link to the track');
    return;
  }
  if (!$('uplok').checked) {
    st.textContent = tr('Confirm that you have the rights to this track');
    return;
  }
  btn.disabled = true;
  st.classList.remove('bad');
  st.textContent = tr('Checking the link…');
  try {
    if (/(^|\.)audius\.co\//i.test(url.replace(/^https:\/\//, '')) && !/\/v1\/tracks\//.test(url)) {
      const r = await fetch(AU + '/resolve?url=' + encodeURIComponent(url) + '&app_name=voxelify');
      const j = await r.json();
      const d = j && j.data;
      if (!d || !d.id) throw new Error('audius');
      url = AU + '/tracks/' + d.id + '/stream?app_name=voxelify';
      if (!title) title = String(d.title || '').slice(0, 100);
      if (!genre && d.genre) genre = String(d.genre).slice(0, 32);
    } else if (/archive\.org\/details\//i.test(url)) {
      throw new Error('iadetails');
    }
  } catch (x) {
    btn.disabled = false;
    st.classList.add('bad');
    st.textContent = tr(
      x && x.message === 'iadetails'
        ? 'For the Internet Archive open the file itself (the “Download” link to the .mp3) and paste that link'
        : 'Couldn’t read this Audius link'
    );
    return;
  }
  if (!title) {
    btn.disabled = false;
    st.classList.add('bad');
    st.textContent = tr('Type the title');
    return;
  }
  const dur = await canPlay(url);
  if (!dur) {
    btn.disabled = false;
    st.classList.add('bad');
    st.textContent = tr(
      'This link can’t be played in the browser. Use Audius, the Internet Archive or a direct link to an mp3 file.'
    );
    return;
  }
  const me = accCur();
  try {
    await FB.db.collection('tracks').add({
      uid: me.google.uid,
      handle: me.handle || '',
      artist: me.name || me.handle || '',
      title,
      nl: title.toLowerCase(),
      url,
      cover: cov || '',
      genre,
      dur: Math.round(dur) || 0,
      at: Date.now(),
      own: true,
      likes: 0,
      dl: !!($('upldl') && $('upldl').checked)
    });
    hideAnim($('upl'));
    toast(trf('“{t}” is published', { t: title }));
    myTracksDraw();
  } catch (x) {
    st.classList.add('bad');
    st.textContent = tr('Not allowed.');
  }
  btn.disabled = false;
};
/* админ: жалобы */
async function reportsDraw() {
  const box = $('prep');
  if (!box) return;
  box.hidden = !ADM;
  if (!ADM) return;
  let L = [];
  try {
    const s = await FB.db.collection('reports').limit(40).get();
    L = s.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(r => !r.kind)
      .sort((x, y) => (y.at || 0) - (x.at || 0));
  } catch (e) {}
  /* заголовок со стрелкой есть у самого раздела */
  $('preph').hidden = !!L.length;
  box.innerHTML = L.length
    ? vxFold(
        'rept',
        tr('Reports'),
        L.map(
          r =>
            `<div class="rprow"><span><b>${esc(r.title || '')}</b><small>${esc(r.reason || '')}</small></span><button class="tg danger" data-rpd="${esc(r.id)}" data-tid="${esc(r.tid)}">${esc(tr('Delete track'))}</button><button class="g" data-rpx="${esc(r.id)}" aria-label="${esc(tr('Dismiss'))}">${ico('x')}</button></div>`
        ),
        true
      )
    : `<p class="hint">${esc(tr('No reports. All quiet.'))}</p>`;
}
$('prep').addEventListener('click', async e => {
  const d = e.target.closest('[data-rpd]'),
    x = e.target.closest('[data-rpx]');
  try {
    if (d) {
      await FB.db.collection('tracks').doc(d.dataset.tid).delete();
      await FB.db.collection('reports').doc(d.dataset.rpd).delete();
      toast(tr('Track deleted'));
    } else if (x) {
      await FB.db.collection('reports').doc(x.dataset.rpx).delete();
    }
    reportsDraw();
  } catch (er) {
    toast(tr('Not allowed.'));
  }
});
window.__ctReady = 1;
/* #Сообщество: лайки, подписки, полки Voxelify в «Для вас», ссылки */
var LIKED = new Set(),
  FOLL = new Set(),
  socUid = '',
  socBusy = null,
  likeBusy = {},
  folBusy = false,
  comAt = 0;
const FV = () => firebase.firestore.FieldValue;
const myUid = () => {
  const m = accCur();
  return m && m.google ? m.google.uid : '';
};
function socLoad(force) {
  const u = myUid();
  if (!u || !fbOn()) {
    LIKED = new Set();
    FOLL = new Set();
    socUid = '';
    return Promise.resolve();
  }
  if (socUid === u && !force) return socBusy || Promise.resolve();
  socUid = u;
  socBusy = (async () => {
    try {
      if (!FB) await fbInit();
      const [l, f] = await Promise.all([
        FB.db.collection('likes').where('uid', '==', u).limit(500).get(),
        FB.db.collection('follows').where('uid', '==', u).limit(500).get()
      ]);
      if (socUid !== u) return;
      LIKED = new Set(l.docs.map(d => d.data().tid));
      FOLL = new Set(f.docs.map(d => d.data().to));
      likeMark();
    } catch (e) {
      socUid = '';
    }
    socBusy = null;
  })();
  return socBusy;
}
setInterval(() => {
  if (fbOn() && myUid() !== socUid) {
    if (!myUid()) {
      LIKED = new Set();
      FOLL = new Set();
      socUid = '';
      likeMark();
    } else socLoad();
  }
}, 2500);
/* один предмет для плеера из записи о треке */
function ctItem(t) {
  return {
    id: 'ct:' + t.id,
    ct: 1,
    cid: t.id,
    uid: t.uid || '',
    handle: t.handle || '',
    likes: +t.likes || 0,
    dl: !!t.dl,
    name: t.title,
    artist: t.artist || '',
    album: '',
    cover: t.cover || null,
    stream: t.url,
    auid: 'ct:' + t.id,
    dur: +t.dur || 0,
    size: 0
  };
}
function ctPlay(list, id) {
  const q = list.map(ctItem);
  if (!q.length) return;
  queue = q;
  uq = [];
  play(
    Math.max(
      0,
      list.findIndex(t => t.id === id)
    )
  );
}
const nfmt = n => {
  n = Math.max(0, +n || 0);
  return n >= 1e6
    ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + 'M'
    : n >= 1e4
      ? Math.round(n / 1e3) + 'K'
      : n >= 1e3
        ? (n / 1e3).toFixed(1).replace('.0', '') + 'K'
        : String(n);
};
function likeBtn(tid, n, cls) {
  const on = LIKED.has(tid);
  return `<button class="g ctlk${on ? ' on' : ''}${cls ? ' ' + cls : ''}" data-vxlike="${esc(tid)}" aria-pressed="${on}" aria-label="${esc(tr(on ? 'Unlike' : 'Like'))}">${ico('heart')}<span>${nfmt(n)}</span></button>`;
}
function ctRow(t, o) {
  return `<div class="ctr"><button class="ctp" data-ctp="${esc(t.id)}" data-ctl="${o.list}" aria-label="${esc(tr('Play'))}"><span class="ctc">${cover({ name: t.title, cover: t.cover }, 44)}</span><span class="cti"><b>${esc(t.title)}</b><small>${esc([o.who ? t.artist : '', t.genre].filter(Boolean).join(' · ') || ' ')}</small></span>${ico('play')}</button>${likeBtn(t.id, t.likes)}<button class="g" data-ctm="${esc(t.id)}" data-ctl="${o.list}" data-o="${(o.who ? 'w' : '') + (o.rep ? 'r' : '') + (o.del ? 'd' : '')}" aria-label="${esc(tr('More'))}">${ico('more')}</button></div>`;
}
/* меню ⋯ у строки трека */
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-ctm]');
    if (!b) return;
    e.stopPropagation();
    const L = ctLists[b.dataset.ctl] ? ctLists[b.dataset.ctl]() : [],
      t = L.find(x => x.id === b.dataset.ctm);
    if (!t) return;
    const o = b.dataset.o || '',
      r = b.getBoundingClientRect();
    showMenu(r.left, r.bottom, ctMenu(t, { who: o.includes('w'), rep: o.includes('r'), del: o.includes('d'), list: L }));
  },
  true
);
/* меню трека исполнителя. o: who — показать автора, rep — жалоба, del — удаление, list — что играть */
function ctMenu(t, o) {
  const it = ctItem(t);
  return [
    { ic: 'play', l: tr('Play'), f: () => ctPlay(o.list || [t], t.id) },
    {
      ic: 'next',
      l: tr('Play next'),
      f: () => {
        if (!queue.length) {
          queue = [it];
          play(0);
          return;
        }
        queue.splice(idx + 1, 0, it);
        toast(tr('Will play next'));
      }
    },
    ...roomItems(it),
    { ic: 'share', l: tr('Share'), f: () => shareLink('t', t.id, t.title) },
    cardItem({ name: t.title, artist: t.artist, cover: t.cover }),
    ...(t.dl ? [{ ic: 'plus', l: tr('Save to library'), f: () => saveRemote(it, false) }] : []),
    ...(o.who && t.uid ? [{ ic: 'user', l: tr('Author’s profile'), f: () => pubOpen(t.uid) }] : []),
    ...(o.rep ? [{ sep: 1 }, { ic: 'warn', l: tr('Report'), f: () => ctReport(o.list || [t], t.id) }] : []),
    ...(o.del ? [{ sep: 1 }, { ic: 'trash', l: tr('Delete'), f: () => ctDel(o.list || [t], t.id) }] : [])
  ];
}
/* то же меню, когда трек исполнителя играет в плеере или лежит в очереди */
function ctPlayerItems(t) {
  const d = {
    id: t.cid,
    uid: t.uid,
    title: t.name,
    artist: t.artist,
    cover: t.cover,
    url: t.stream,
    likes: t.likes,
    dl: t.dl,
    dur: t.dur
  };
  return [
    { ic: 'heart', l: tr(LIKED.has(t.cid) ? 'Unlike' : 'Like'), on: LIKED.has(t.cid), f: () => likeTog(t.cid) },
    ...ctMenu(d, { who: 1, rep: myUid() !== t.uid, del: !!ADM || myUid() === t.uid, list: [d] })
  ];
}
/* лайки */
function likeMark() {
  document.querySelectorAll('[data-vxlike]').forEach(b => {
    const on = LIKED.has(b.dataset.vxlike);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', tr(on ? 'Unlike' : 'Like'));
  });
  nowLikeUpd();
}
function likeCount(tid, d) {
  const all = [
    ...ctMine,
    ...ctPub,
    ...ctFound,
    ...Object.values(discL)
      .flat()
      .filter(x => x && x.ct)
  ];
  let n = null;
  all.forEach(t => {
    const id = t.ct ? t.cid : t.id;
    if (id !== tid) return;
    t.likes = Math.max(0, (+t.likes || 0) + d);
    n = t.likes;
  });
  queue.forEach(t => {
    if (t && t.ct && t.cid === tid) t.likes = Math.max(0, (+t.likes || 0) + d);
  });
  document
    .querySelectorAll(`[data-vxlike="${CSS.escape(tid)}"] span`)
    .forEach(s => (s.textContent = nfmt(n != null ? n : Math.max(0, (parseInt(s.textContent) || 0) + d))));
  document.querySelectorAll(`[data-vxn="${CSS.escape(tid)}"]`).forEach(s => (s.textContent = nfmt(n || 0)));
  if ($('pubst') && !$('pub').hidden) pubStatUpd();
}
async function likeTog(tid) {
  const u = myUid();
  if (!u) {
    toast(tr('Sign in with Google or e-mail to like tracks'));
    return;
  }
  if (likeBusy[tid]) return;
  likeBusy[tid] = 1;
  try {
    if (!FB) await fbInit();
    await socLoad();
    if (window.__modReady && myMod().ban) {
      toast(tr('Your account is banned'));
      return;
    }
    const on = !LIKED.has(tid),
      b = FB.db.batch(),
      ref = FB.db.collection('likes').doc(tid + '_' + u);
    if (on) b.set(ref, { uid: u, tid, at: Date.now() });
    else b.delete(ref);
    b.update(FB.db.collection('tracks').doc(tid), { likes: FV().increment(on ? 1 : -1) });
    await b.commit();
    on ? LIKED.add(tid) : LIKED.delete(tid);
    likeCount(tid, on ? 1 : -1);
    likeMark();
    if (on) {
      comAt = 0;
      const el = document.querySelector(`[data-vxlike="${CSS.escape(tid)}"]`);
      if (el) {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
    }
  } catch (e) {
    toast(tr(e && e.message === 'not-found' ? 'This track was deleted' : 'Not allowed.'));
  } finally {
    likeBusy[tid] = 0;
  }
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-vxlike]');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    likeTog(b.dataset.vxlike);
  },
  true
);
/* сердце в плеере для треков исполнителей */
function nowLikeUpd() {
  const b = $('nowlk'),
    t = queue[idx];
  if (!b) return;
  b.hidden = !(t && t.ct);
  if (b.hidden) return;
  b.dataset.vxlike = t.cid;
  const on = LIKED.has(t.cid);
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on);
  b.querySelector('span').textContent = nfmt(t.likes);
}
{
  const sv = $('now') && $('now').querySelector('.n');
  if (sv) {
    sv.insertAdjacentHTML(
      'afterend',
      `<button class="g ctlk" id="nowlk" hidden aria-label="${esc(tr('Like'))}">${ico('heart')}<span>0</span></button>`
    );
  }
}
a.addEventListener('play', nowLikeUpd);
a.addEventListener('loadstart', () => setTimeout(nowLikeUpd, 0));
/* подписки */
async function folTog(to) {
  const u = myUid();
  if (!u) {
    toast(tr('Sign in with Google or e-mail to follow people'));
    return;
  }
  if (u === to) {
    toast(tr('That’s your own profile'));
    return;
  }
  if (folBusy) return;
  folBusy = true;
  try {
    if (!FB) await fbInit();
    await socLoad();
    if (window.__modReady && myMod().ban) {
      toast(tr('Your account is banned'));
      return;
    }
    const on = !FOLL.has(to),
      b = FB.db.batch(),
      ref = FB.db.collection('follows').doc(u + '_' + to);
    if (on) b.set(ref, { uid: u, to, at: Date.now() });
    else b.delete(ref);
    b.update(FB.db.collection('users').doc(to), { fol: FV().increment(on ? 1 : -1) });
    await b.commit();
    on ? FOLL.add(to) : FOLL.delete(to);
    comAt = 0;
    delete discL.vx_fol;
    if (pubD && pubUid === to) {
      pubD.fol = Math.max(0, (+pubD.fol || 0) + (on ? 1 : -1));
      pubStatUpd();
    }
    toast(on ? trf('You follow @{h}', { h: pubD && pubUid === to ? pubD.handle : '' }) : tr('Unfollowed'));
  } catch (e) {
    toast(tr('Not allowed.'));
  } finally {
    folBusy = false;
  }
}
/* ссылки: …#u=имя открывает профиль, …#t=номер — трек */
function shareUrl(k, v) {
  return location.origin + location.pathname + '#' + k + '=' + encodeURIComponent(v);
}
async function shareLink(k, v, title) {
  const u = shareUrl(k, v);
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      await navigator.share({ title: title || 'Voxelify', url: u });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  let ok = false;
  try {
    await navigator.clipboard.writeText(u);
    ok = true;
  } catch (e) {
    try {
      const x = document.createElement('textarea');
      x.value = u;
      x.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(x);
      x.select();
      ok = document.execCommand('copy');
      x.remove();
    } catch (e2) {}
  }
  window.__lastShare = u;
  toast(ok ? tr('Link copied') : u);
}
async function takeShare() {
  const m = location.hash.match(/^#(u|t)=([A-Za-z0-9_.%-]{1,64})$/);
  if (!m) return;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
  const v = decodeURIComponent(m[2]);
  if (!fbOn()) {
    toast(tr('This link works in the online version of Voxelify'));
    return;
  }
  try {
    const fb = await fbInit();
    if (!fb) return;
    if (m[1] === 'u') {
      const h = await fb.db.collection('handles').doc(v.toLowerCase()).get();
      if (!h.exists) {
        toast(tr('Profile not found'));
        return;
      }
      pubOpen(h.data().uid);
    } else {
      const d = await fb.db.collection('tracks').doc(v).get();
      if (!d.exists) {
        toast(tr('This track was deleted'));
        return;
      }
      const t = { id: d.id, ...d.data() };
      ctFound = [t];
      ctPlay([t], t.id);
      toast(trf('“{t}” by {a}', { t: t.title, a: t.artist || '@' + (t.handle || '') }));
    }
  } catch (e) {
    toast(tr('Couldn’t reach Google. Check the internet and try again.'));
  }
}
addEventListener('hashchange', takeShare);
appReady.catch(() => {}).then(() => setTimeout(takeShare, 300));
/* публичный профиль: подписчики, лайки, треки; кнопки «Подписаться» и «Поделиться» */
function pubStatUpd() {
  const s = $('pubst');
  if (!s || !pubD) return;
  const lk = ctPub.reduce((x, t) => x + (+t.likes || 0), 0),
    self = myUid() === pubUid,
    fo = FOLL.has(pubUid);
  s.innerHTML = `<div class="pstat"><span><b>${nfmt(pubD.fol)}</b>${esc(tr('followers'))}</span><span><b>${nfmt(lk)}</b>${esc(tr('likes'))}</span><span><b>${ctPub.length}</b>${esc(tr('tracks'))}</span></div>
 <div class="pacts">${self ? '' : `<button class="${fo ? 'tg on' : 'tgbig'}" id="pubfo">${ico(fo ? 'check' : 'plus')} ${esc(tr(fo ? 'Following' : 'Follow'))}</button>`}<button class="tg" id="pubsh">${ico('share')} ${esc(tr('Share'))}</button></div>`;
  frBtns();
}
$('pubb').addEventListener('click', e => {
  if (e.target.closest('#pubfo')) folTog(pubUid);
  else if (e.target.closest('#pubsh') && pubD) shareLink('u', pubD.handle, (pubD.name || pubD.handle) + ' · Voxelify');
});
const ctSearch35 = ctSearch;
ctSearch = function () {
  ctSearch35();
  setTimeout(likeMark, 1200);
};
/* «Для вас»: сначала исполнители Voxelify */
function comShelves() {
  const S = [
    ['vx_pop', tr('Popular on Voxelify')],
    ['vx_new', tr('New on Voxelify')]
  ];
  if (FOLL.size) S.unshift(['vx_fol', tr('From people you follow')]);
  return S;
}
async function comFetch(k) {
  const c = FB.db.collection('tracks');
  let s;
  if (k === 'vx_pop') s = await c.orderBy('likes', 'desc').limit(16).get();
  else if (k === 'vx_new') s = await c.orderBy('at', 'desc').limit(16).get();
  else {
    const ids = [...FOLL].slice(0, 10);
    if (!ids.length) return [];
    s = await c.where('uid', 'in', ids).limit(40).get();
  }
  let L = s.docs.map(d => ({ id: d.id, ...d.data() }));
  if (k === 'vx_pop') L = L.filter(t => (+t.likes || 0) > 0);
  if (k === 'vx_fol') L.sort((x, y) => (y.at || 0) - (x.at || 0));
  const bad = new Set(
    Object.entries(MOD)
      .filter(([, m]) => m && m.ban)
      .map(([u]) => u)
  );
  return L.filter(t => !bad.has(t.uid))
    .slice(0, 16)
    .map(ctItem);
}
const discCards35 = discCards;
discCards = function (k) {
  if (!k.startsWith('vx_')) return discCards35(k);
  const cur = queue[idx];
  return discL[k]
    .map(
      (t, i) =>
        `<div class="card rcard vxc${cur && cur.id === t.id ? ' on' : ''}" data-rk="${esc(k)}" data-ri="${i}" role="button" tabindex="0">${cover(t, 132)}<b>${esc(t.name)}</b><small>${esc(t.artist || '@' + t.handle)}${t.likes ? ` · <span class="vxh">${ico('heart')}<span data-vxn="${esc(t.cid)}">${nfmt(t.likes)}</span></span>` : ''}</small>${likeBtn(t.cid, t.likes, 'cadd')}</div>`
    )
    .join('');
};
const drawDisc35 = drawDisc;
drawDisc = function () {
  drawDisc35();
  if (!fbOn() || offline()) return;
  const head = document.querySelector('#list .dhead');
  if (!head) return;
  const my = discTok;
  if (Date.now() - comAt > 120000) {
    comShelves().forEach(([k]) => delete discL[k]);
    comAt = Date.now();
  }
  const draw1 = () => {
    if (my !== discTok || tab !== 'disc') return;
    document.querySelectorAll('#list .dsec.vxsh').forEach(x => x.remove());
    const h = comShelves()
      .filter(([k]) => !discL[k] || discL[k].length)
      .map(
        ([k, t]) =>
          `<section class="dsec vxsh" data-dk="${esc(k)}"><h3 class="shh"><span class="vxlogo">${ico('spark')}</span>${esc(t)}</h3><div class="cards">${discL[k] ? discCards(k) : `<div class="dload">${esc(tr('Loading…'))}</div>`}</div></section>`
      )
      .join('');
    head.insertAdjacentHTML('afterend', h);
  };
  draw1();
  (async () => {
    try {
      if (!FB) await fbInit();
      await socLoad();
    } catch (e) {}
    if (my !== discTok) return;
    draw1();
    for (const [k] of comShelves()) {
      if (discL[k]) continue;
      try {
        discL[k] = await comFetch(k);
      } catch (e) {
        discL[k] = [];
      }
      if (my !== discTok || tab !== 'disc') return;
      draw1();
    }
  })();
};
/* загрузка: разрешить слушателям сохранять трек */
{
  const ok = $('uplok');
  if (ok)
    ok.closest('label').insertAdjacentHTML(
      'beforebegin',
      `<label class="uplck"><input type="checkbox" id="upldl"> <span>${esc(tr('Let listeners save it to their library (download)'))}</span></label>`
    );
}
const uplOpen35 = uplOpen;
uplOpen = function () {
  uplOpen35();
  const d = $('upldl');
  if (d) d.checked = false;
};
window.__socReady = 1;
