/* ─── Поиск людей, галочки, жалобы ─── */
/* ================= #Поиск людей, галочки и модерация (нужен Firebase; за соблюдением следят правила базы) ================= */
var MOD = {},
  ADM = false,
  pubUid = null,
  pubD = null,
  pubAdm = false,
  pubEd = false;

var MODT = {};
async function modGet(uid, force) {
  if (!FB || !uid) return {};
  if (MOD[uid] && !force && Date.now() - (MODT[uid] || 0) < 60000) return MOD[uid];
  try {
    const s = await FB.db.collection('mod').doc(uid).get();
    MOD[uid] = s.exists ? s.data() || {} : {};
    MODT[uid] = Date.now();
  } catch (e) {
    MOD[uid] = MOD[uid] || {};
  }
  return MOD[uid];
}
/* ниже дополнена 6 раз, все места: node tools/where.js meLoad */
async function meLoad() {
  const a = accCur();
  ADM = false;
  if (!a || !a.google) return;
  if (!FB && !(await fbInit())) return;
  const em = String(window.VX_OWNER_EMAIL || '')
    .trim()
    .toLowerCase();
  if (em && String(a.google.email || '').toLowerCase() === em) ADM = 'owner';
  else {
    try {
      const s = await FB.db.collection('admins').doc(a.google.uid).get();
      if (s.exists) ADM = 'admin';
    } catch (e) {}
  }
  await modGet(a.google.uid, true);
  if (!$('prof').hidden) profDraw();
}
const myMod = () => {
  const a = accCur();
  return a && a.google ? MOD[a.google.uid] || {} : {};
};
/* #поиск людей: по @имени или по имени (только профили Google) */
var pplT = 0,
  pplTok = 0;
function pplQuery() {
  clearTimeout(pplT);
  const raw = $('q').value.trim().toLowerCase(),
    q = raw.replace(/^@/, ''),
    box = $('ppl');
  if (!fbOn() || q.length < 2 || tab === 'pl') {
    pplTok++;
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  pplT = setTimeout(async () => {
    const my = ++pplTok,
      fb = await fbInit();
    if (!fb || my !== pplTok) return;
    try {
      const FP = firebase.firestore.FieldPath.documentId(),
        hq = q.replace(/[^a-z0-9_.]/g, ''),
        out = new Map();
      if (hq.length >= 2) {
        const s = await fb.db
          .collection('handles')
          .where(FP, '>=', hq)
          .where(FP, '<=', hq + '')
          .limit(8)
          .get();
        for (const d of s.docs) {
          const u = (d.data() || {}).uid;
          if (u && !out.has(u)) out.set(u, null);
        }
      }
      if (!raw.startsWith('@')) {
        const s2 = await fb.db
          .collection('users')
          .orderBy('nl')
          .startAt(q)
          .endAt(q + '')
          .limit(8)
          .get();
        for (const d of s2.docs) out.set(d.id, d.data());
      }
      const rows = [];
      for (const [uid, d0] of out) {
        let d = d0;
        if (!d) {
          const s = await fb.db.collection('users').doc(uid).get();
          if (!s.exists) continue;
          d = s.data();
        }
        rows.push({ uid, d, m: await modGet(uid) });
      }
      if (my !== pplTok) return;
      rows.sort((x, y) => (y.m.verified ? 1 : 0) - (x.m.verified ? 1 : 0));
      if (!rows.length && !raw.startsWith('@')) {
        box.hidden = true;
        box.innerHTML = '';
        return;
      }
      box.hidden = false;
      box.innerHTML =
        `<h3 class="shh">${esc(tr('People'))}</h3>` +
        (rows.length
          ? `<div class="ppll">${rows.map(pplRow).join('')}</div>`
          : `<p class="hint">${esc(tr('No one found. Only profiles linked to Google or e-mail can be found.'))}</p>`);
    } catch (e) {
      if (my === pplTok) {
        box.hidden = true;
      }
    }
  }, 400);
}
/* человек в поиске */
function pplRow(r) {
  const d = fdStrip(r.d, r.m) || {},
    name = d.name || d.handle;
  return `<button class="pplr" data-uid="${esc(r.uid)}">${avFr({ name, col: d.col, av: d.av, frame: d.frame, frimg: d.frimg }, 42)}<span><b>${esc(name)}${withTag(r.d, false, () => modTags(r.m))}</b><small>@${esc(d.handle || '')}</small></span></button>`;
}
$('q').addEventListener('input', pplQuery);
$('ppl').onclick = e => {
  const r = e.target.closest('[data-uid]');
  if (r) pubOpen(r.dataset.uid);
};
/* #чужой профиль */
async function pubOpen(uid) {
  pubUid = uid;
  pubEd = false;
  $('pubb').innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  showAnim($('pub'));
  try {
    if (!FB) await fbInit();
    const s = await FB.db.collection('users').doc(uid).get();
    pubD = s.exists ? s.data() : null;
    await modGet(uid, true);
    pubAdm = false;
    if (ADM === 'owner') {
      try {
        pubAdm = (await FB.db.collection('admins').doc(uid).get()).exists;
      } catch (e) {}
    }
    pubDraw();
  } catch (e) {
    $('pubb').innerHTML = `<p class="hint">${esc(tr('Couldn’t reach Google. Check the internet and try again.'))}</p>`;
  }
}
/* Чужой профиль целиком: карточка, а под ней по порядку числа и кнопки, любимые треки, треки, кнопки модератора, общие серверы и друзья */
function pubDraw() {
  const B = $('pubb'),
    m = MOD[pubUid] || {},
    /* вещи основателя видны только у настоящего основателя */
    d = fdStrip(pubD, m);
  B.innerHTML =
    (!d ? `<p class="hint">${esc(tr('This profile was deleted.'))}</p>` : pubCardHtml(d, m) + (pubEd ? pubEditHtml(d) : '')) +
    adminHtml(m);
  /* место для треков: перед кнопками модератора, а если их нет — в конце */
  const h = `<h3 class="sgh" id="pubth" hidden>${esc(tr('Tracks'))}</h3><div id="pubt" hidden></div>`,
    adm = B.querySelector('.admb');
  if (adm) adm.previousElementSibling.insertAdjacentHTML('beforebegin', h);
  else B.insertAdjacentHTML('beforeend', h);
  if (!d) return;
  pubTracksDraw();
  /* подписчики, «Подписаться», кнопки дружбы */
  const c = B.querySelector('.pcard');
  c.insertAdjacentHTML('afterend', '<div id="pubst"></div>');
  pubStatUpd();
  socLoad().then(pubStatUpd);
  /* остальное на карточке: что слушает, медали и песня, цвет, стиль имени и статус */
  pubListening();
  pubPins();
  psCardAdd(c, pubD, false);
  cbgPaint(c, pubD);
  custApply(c, pubD);
  pubPres();
  frFitAll();
  pubMutual();
}
/* сама карточка: обложка, аватар, имя, отметки, «О себе», наклейки */
function pubCardHtml(d, m) {
  const p = { ...d, name: d.name || d.handle },
    ban = m.ban ? `<p class="mban">${esc(tr('This account is banned'))}${m.reason ? ': ' + esc(m.reason) : ''}</p>` : '',
    scam = m.scam ? `<p class="mban scam">${esc(tr('Marked as SCAM by the administration. Be careful.'))}</p>` : '';
  return `<div class="pcard"><div class="pcbn" style="${covStyle(p)}"></div><div class="pcin">${avFr(p, 84)}
   <div class="pcn"><b>${esc(p.name)}</b>${withTag(pubD, false, () => modTags(m))}${d.genre ? `<span class="pcg">${esc(d.genre)}</span>` : ''}</div>
   <div class="pch">@${esc(d.handle || '')}</div>${ban}${scam}${d.bio ? `<p class="pcb">${esc(d.bio)}</p>` : ''}</div>${stkHtml(p)}</div>`;
}
/* правка чужого профиля администратором */
function pubEditHtml(d) {
  return `<div class="admed">
   <label class="fld"><span>${esc(tr('Username'))}</span><div class="hdl"><b>@</b><input id="ade_h" maxlength="20" value="${esc(d.handle || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></div></label>
   <label class="fld"><span>${esc(tr('Name'))}</span><input id="ade_n" class="num txt" maxlength="20" value="${esc(d.name || '')}"></label>
   <label class="fld"><span>${esc(tr('About me'))}</span><textarea id="ade_b" maxlength="160" rows="2">${esc(d.bio || '')}</textarea></label>
   <div class="set-actions"><button class="cancel" data-adm="edx">${esc(tr('Cancel'))}</button><button data-adm="eds">${esc(tr('Save'))}</button></div></div>`;
}
/* Кнопки команды Voxelify в чужом профиле. Список зависит от должности: ADM — '', 'mod', 'admin' или 'owner' */
function adminHtml(m) {
  if (!ADM) return '';
  if (ADM === 'mod') return adminHtmlMod(m);
  const me = accCur(),
    self = me && me.google && me.google.uid === pubUid,
    owner = ADM === 'owner',
    b = (k, name, cls, icon) =>
      `<button class="tg${cls || ''}" data-adm="${k}">${icon ? ico(icon) + ' ' : ''}${esc(tr(name))}</button>`,
    L = [];
  if (owner && pubUid)
    L.push(`<button class="tg on" data-dng="${esc(pubUid)}">${ico('crown')} ${esc(tr('Give a donor status'))}</button>`);
  L.push(b('ver', m.verified ? 'Remove the check mark' : 'Give the check mark', m.verified ? ' on' : '', 'verified'));
  if (!self) {
    L.push(
      m.scam
        ? `<span class="admn">SCAM · ${esc(tr('permanent'))}</span>`
        : '<button class="tg danger" data-adm="scam">SCAM</button>'
    );
    L.push(b('ban', m.ban ? 'Unban' : 'Ban', ' danger'));
  }
  if (pubD && !pubEd) L.push(b('edit', 'Edit profile', '', 'edit'), b('reset', 'Reset photo, cover and stickers'));
  if (pubD && !self) L.push(b('del', 'Delete profile', ' danger', 'trash'));
  if (owner && !self) L.push(b('admin', pubAdm ? 'Remove admin rights' : 'Make administrator', pubAdm ? ' on' : ''));
  return `<h3 class="sgh">${esc(tr('Administration'))}</h3><div class="admb">${L.join('\n ')}</div>
 <small class="hint">${esc(tr('Marks are tied to the account: deleting the profile or creating it again does not remove them.'))}</small>`;
}
/* выдать или снять отметку (галочка, роль, статус) */
async function modSet(o) {
  const me = accCur();
  await FB.db
    .collection('mod')
    .doc(pubUid)
    .set({ ...o, by: me && me.google ? me.google.uid : '', at: Date.now() }, { merge: true });
  MOD[pubUid] = { ...(MOD[pubUid] || {}), ...o };
}
$('pubb').addEventListener('click', async e => {
  const b = e.target.closest('[data-adm]');
  if (!b || !ADM) return;
  const k = b.dataset.adm,
    m = MOD[pubUid] || {},
    h = (pubD && pubD.handle) || '';
  const run = async (f, msg) => {
    b.disabled = true;
    try {
      await f();
      if (msg) toast(msg);
      pubDraw();
      pplQuery();
      const me = accCur();
      if (me && me.google && me.google.uid === pubUid) meLoad();
    } catch (x) {
      b.disabled = false;
      toast(tr('Not allowed.'));
    }
  };
  if (k === 'ver') run(() => modSet({ verified: !m.verified }), tr(m.verified ? 'Check mark removed' : 'Check mark given'));
  else if (k === 'scam')
    ask(
      'Mark this profile as SCAM? The mark cannot be removed in the app.',
      () => run(() => modSet({ scam: true }), tr('Marked as SCAM')),
      'SCAM',
      true
    );
  else if (k === 'ban') {
    if (m.ban) run(() => modSet({ ban: false, reason: '' }), tr('Unbanned'));
    else {
      const r = prompt(tr('Reason for the ban (optional)'), '');
      if (r === null) return;
      run(() => modSet({ ban: true, reason: String(r).slice(0, 120) }), tr('Banned'));
    }
  } else if (k === 'edit') {
    pubEd = true;
    pubDraw();
  } else if (k === 'edx') {
    pubEd = false;
    pubDraw();
  } else if (k === 'eds') {
    const nh = $('ade_h').value.toLowerCase().trim(),
      nn = $('ade_n').value.trim().slice(0, 20),
      nb = $('ade_b').value.slice(0, 160);
    if (!hOk(nh)) {
      toast(tr('3–20 characters: Latin letters, digits, _ and a dot'));
      return;
    }
    run(async () => {
      const U = FB.db.collection('users').doc(pubUid);
      if (nh !== h) {
        await FB.db.runTransaction(async tx => {
          const r = FB.db.collection('handles').doc(nh),
            s = await tx.get(r);
          if (s.exists && (s.data() || {}).uid !== pubUid) throw new Error('taken');
          tx.set(r, { uid: pubUid });
          if (h) tx.delete(FB.db.collection('handles').doc(h));
          tx.update(U, { handle: nh, handleAt: firebase.firestore.FieldValue.serverTimestamp() });
        });
      }
      await U.update({ name: nn, nl: nn.toLowerCase(), bio: nb });
      pubD = { ...pubD, handle: nh, name: nn, bio: nb };
      pubEd = false;
    }, tr('Saved'));
  } else if (k === 'reset')
    run(async () => {
      await FB.db.collection('users').doc(pubUid).update({ av: '', cover: '', covimg: '', frimg: '', stk: [] });
      pubD = { ...pubD, av: '', cover: '', covimg: '', frimg: '', stk: [] };
    }, tr('Saved'));
  else if (k === 'del')
    ask(
      'Delete this profile from Voxelify? Marks (check mark, SCAM, ban) stay with the Google account.',
      () =>
        run(async () => {
          await FB.db.collection('users').doc(pubUid).delete();
          if (h) await FB.db.collection('handles').doc(h).delete();
          pubD = null;
        }, tr('Profile deleted')),
      'Delete'
    );
  else if (k === 'admin')
    run(async () => {
      const r = FB.db.collection('admins').doc(pubUid);
      if (pubAdm) await r.delete();
      else await r.set({ by: accCur().google.uid, at: Date.now() });
      pubAdm = !pubAdm;
    }, tr('Saved'));
});
$('pubx').onclick = () => hideAnim($('pub'));
$('pub').onclick = e => {
  if (e.target === $('pub')) hideAnim($('pub'));
};
/* #ограничения против кучи одноразовых профилей */
const ACCMAX = 3,
  MADEMAX = 6;
function madeN() {
  try {
    return +localStorage.getItem('voxelify-made') || 0;
  } catch (e) {
    return 0;
  }
}
function madeInc() {
  try {
    localStorage.setItem('voxelify-made', madeN() + 1);
  } catch (e) {}
}
function canMake() {
  if (ACC.list.length >= ACCMAX) {
    toast(trf('Up to {n} profiles on one device. Delete one first.', { n: ACCMAX }));
    return false;
  }
  if (madeN() >= MADEMAX) {
    toast(tr('This device has created too many profiles. Sign in to an existing one.'));
    return false;
  }
  return true;
}
$('hubppl').onclick = () => {
  hideAnim($('prof'));
  if (!fbOn()) {
    toast(tr('People search is not available yet.'));
    return;
  }
  $('q').value = '@';
  $('q').focus();
  window.scrollTo(0, 0);
};
window.__modReady = 1;
sfxUI();
