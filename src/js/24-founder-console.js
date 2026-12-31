/* ─── Консоль основателя ─── */
/* ================= #Консоль основателя ================= */
/* Открывается только владельцу. Кнопки лишь отправляют запросы: что действительно можно, решают правила Firestore */
const ADC = { list: [], mod: {}, full: false, uid: '', tracks: [], adm: false, ed: false, tok: 0, busy: false },
  ADCMAX = 100;
/* основатель ли это */
const adcOwner = () => ADM === 'owner';
const adcUser = () => ADC.list.find(x => x.uid === ADC.uid);
const adcErr = e =>
  toast(
    e && e.message === 'taken'
      ? tr('This username is taken')
      : e && e.code === 'permission-denied'
        ? tr('Not allowed.')
        : tr('Couldn’t reach Google. Check the internet and try again.')
  );
/* открыть консоль основателя. Ниже дополнена 2 раза, все места: node tools/where.js adcOpen */
async function adcOpen() {
  if (!adcOwner()) {
    toast(tr('Only the founder can open the console'));
    return;
  }
  ADC.uid = '';
  ADC.ed = false;
  $('adcq').value = '';
  $('adcl').innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  showAnim($('adc'));
  await adcLoad();
}
/* загрузить людей для консоли */
async function adcLoad() {
  const my = ++ADC.tok;
  try {
    if (!FB) await fbInit();
    const [u, m] = await Promise.all([FB.db.collection('users').limit(ADCMAX).get(), FB.db.collection('mod').limit(300).get()]);
    if (my !== ADC.tok) return;
    ADC.list = u.docs.map(d => ({ uid: d.id, d: d.data() }));
    ADC.full = u.size >= ADCMAX;
    ADC.mod = {};
    m.docs.forEach(d => {
      ADC.mod[d.id] = d.data() || {};
    });
    adcDraw();
  } catch (e) {
    if (my === ADC.tok)
      $('adcl').innerHTML = `<p class="hint">${esc(tr('Couldn’t reach Google. Check the internet and try again.'))}</p>`;
  }
}
let adcT = 0;
/* поиск человека в консоли */
function adcQuery() {
  clearTimeout(adcT);
  ADC.uid = '';
  adcDraw();
  if (!ADC.full) return;
  const q = $('adcq').value.trim().toLowerCase().replace(/^@/, '');
  if (q.length < 2) return;
  adcT = setTimeout(async () => {
    const my = ++ADC.tok;
    try {
      const U = FB.db.collection('users'),
        end = q + '',
        r = await Promise.all([
          U.orderBy('nl').startAt(q).endAt(end).limit(20).get(),
          U.orderBy('handle').startAt(q).endAt(end).limit(20).get()
        ]);
      if (my !== ADC.tok) return;
      for (const s of r)
        for (const d of s.docs) if (!ADC.list.some(x => x.uid === d.id)) ADC.list.push({ uid: d.id, d: d.data() });
      for (const x of ADC.list) if (!ADC.mod[x.uid]) ADC.mod[x.uid] = MOD[x.uid] || {};
      adcDraw();
    } catch (e) {
      if (my === ADC.tok) adcErr(e);
    }
  }, 400);
}
/* выбрать человека */
async function adcPick(uid) {
  ADC.uid = uid;
  ADC.ed = false;
  ADC.tracks = [];
  ADC.adm = false;
  adcCard();
  const my = ++ADC.tok;
  try {
    const [t, a, u, m] = await Promise.all([
      ctOf(uid),
      FB.db.collection('admins').doc(uid).get(),
      FB.db.collection('users').doc(uid).get(),
      FB.db.collection('mod').doc(uid).get()
    ]);
    if (my !== ADC.tok || ADC.uid !== uid) return;
    ADC.tracks = t;
    ADC.adm = a.exists;
    ADC.mod[uid] = m.exists ? m.data() || {} : {};
    const x = adcUser();
    if (x && u.exists) x.d = u.data();
    adcCard();
  } catch (e) {
    if (my === ADC.tok) adcErr(e);
  }
}
const adcSetU = o =>
  adcRun(async uid => {
    await FB.db.collection('users').doc(uid).update(o);
    const x = ADC.list.find(y => y.uid === uid);
    if (x) x.d = { ...x.d, ...o };
  });
/* изменить права или статус выбранного */
async function adcMod(uid, o) {
  await FB.db
    .collection('mod')
    .doc(uid)
    .set({ ...o, by: myUid(), at: Date.now() }, { merge: true });
  ADC.mod[uid] = { ...(ADC.mod[uid] || {}), ...o };
  MOD[uid] = { ...(MOD[uid] || {}), ...o };
}
$('adcl').addEventListener('click', e => {
  const r = e.target.closest('[data-uid]');
  if (r && r.dataset.uid) {
    adcPick(r.dataset.uid);
    return;
  }
  const t = e.target.closest('[data-adct]');
  if (t) {
    const id = t.dataset.adct;
    ask(
      'Delete this track from Voxelify? The file stays where it is hosted.',
      () =>
        adcRun(async () => {
          await FB.db.collection('tracks').doc(id).delete();
          ADC.tracks = ADC.tracks.filter(x => x.id !== id);
        }, 'Track deleted'),
      'Delete',
      true
    );
    return;
  }
  const b = e.target.closest('[data-adc]');
  if (!b) return;
  const k = b.dataset.adc,
    x = adcUser();
  if (!x) return;
  const uid = x.uid,
    d = x.d || {},
    m = ADC.mod[uid] || {},
    self = myUid() === uid;
  if (self && ['scam', 'admin', 'ban', 'del'].includes(k)) return;
  if (k === 'back') {
    ADC.uid = '';
    adcDraw();
  } else if (k === 'open') {
    hideAnim($('adc'));
    pubOpen(uid);
  } else if (k === 'uid') {
    (navigator.clipboard ? navigator.clipboard.writeText(uid) : Promise.reject())
      .then(() => toast(tr('Copied')))
      .catch(() => toast(uid));
  } else if (k === 'edit') {
    ADC.ed = true;
    adcCard();
  } else if (k === 'edx') {
    ADC.ed = false;
    adcCard();
  } else if (k === 'eds') {
    const nh = $('adc_h').value.toLowerCase().trim(),
      o = {
        name: $('adc_n').value.trim().slice(0, 20),
        bio: $('adc_b').value.slice(0, 160),
        status: $('adc_s').value.slice(0, 60)
      },
      h = d.handle || '';
    if (!hOk(nh)) {
      toast(tr('3–20 characters: Latin letters, digits, _ and a dot'));
      return;
    }
    o.nl = o.name.toLowerCase();
    adcRun(async () => {
      const U = FB.db.collection('users').doc(uid);
      if (nh !== h)
        await FB.db.runTransaction(async tx => {
          const H = FB.db.collection('handles').doc(nh),
            s = await tx.get(H);
          if (s.exists && (s.data() || {}).uid !== uid) throw new Error('taken');
          tx.set(H, { uid });
          if (h) tx.delete(FB.db.collection('handles').doc(h));
          tx.update(U, { handle: nh, handleAt: firebase.firestore.FieldValue.serverTimestamp() });
        });
      x.d = { ...x.d, handle: nh };
      await U.update(o);
      x.d = { ...x.d, ...o };
      ADC.ed = false;
    });
  } else if (k === 'rname')
    ask(
      'Reset the name and bio of this profile?',
      () => adcSetU({ name: d.handle || 'user', nl: d.handle || 'user', bio: '', status: '' }),
      'Reset'
    );
  else if (k === 'rav') adcSetU({ av: '' });
  else if (k === 'rcov') adcSetU({ cover: '', covimg: '' });
  else if (k === 'rstk') adcSetU({ stk: [] });
  else if (k === 'rfrm') adcSetU({ frame: '', frimg: '' });
  else if (k === 'ver') adcRun(() => adcMod(uid, { verified: !m.verified }));
  else if (k === 'scam')
    ask(
      m.scam ? 'Remove the SCAM mark from this profile?' : 'Mark this profile as SCAM?',
      () => adcRun(() => adcMod(uid, { scam: !m.scam })),
      m.scam ? 'Remove' : 'SCAM',
      true
    );
  else if (k === 'ban') {
    const r = $('adc_r') ? $('adc_r').value.trim().slice(0, 120) : '';
    if (m.ban) adcRun(() => adcMod(uid, { ban: false, reason: '' }), 'Unbanned');
    else ask('Ban this profile?', () => adcRun(() => adcMod(uid, { ban: true, reason: r }), 'Banned'), 'Ban', true);
  } else if (k === 'admin')
    ask(
      ADC.adm
        ? 'Remove admin rights from this profile?'
        : 'Make this person an administrator? They will be able to ban people and delete profiles and tracks.',
      () =>
        adcRun(async () => {
          const on = !ADC.adm,
            B = FB.db.batch(),
            A = FB.db.collection('admins').doc(uid);
          if (on) B.set(A, { by: myUid(), at: Date.now() });
          else B.delete(A);
          B.set(FB.db.collection('mod').doc(uid), { role: on ? 'admin' : '', by: myUid(), at: Date.now() }, { merge: true });
          await B.commit();
          ADC.adm = on;
          ADC.mod[uid] = { ...m, role: on ? 'admin' : '' };
          MOD[uid] = { ...(MOD[uid] || {}), role: on ? 'admin' : '' };
        }),
      'Yes',
      true
    );
  else if (k === 'trk')
    ask(
      'Delete all tracks of this person? This cannot be undone.',
      () =>
        adcRun(async () => {
          for (const t of [...ADC.tracks]) {
            await FB.db.collection('tracks').doc(t.id).delete();
            ADC.tracks = ADC.tracks.filter(y => y !== t);
          }
        }, 'Track deleted'),
      'Delete',
      true
    );
  else if (k === 'del')
    ask(
      'Delete this profile from Voxelify? Marks (check mark, SCAM, ban) stay with the Google account.',
      () =>
        adcRun(async () => {
          const B = FB.db.batch();
          B.delete(FB.db.collection('users').doc(uid));
          if (d.handle) B.delete(FB.db.collection('handles').doc(d.handle));
          await B.commit();
          ADC.list = ADC.list.filter(y => y.uid !== uid);
          ADC.uid = '';
        }, 'Profile deleted'),
      'Delete',
      true
    );
});
$('adcq').oninput = adcQuery;
$('adcx').onclick = () => hideAnim($('adc'));
$('adc').onclick = e => {
  if (e.target === $('adc')) hideAnim($('adc'));
};
$('hubadc').onclick = () => {
  hideAnim($('prof'));
  adcOpen();
};
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && !$('adc').hidden && $('ask').hidden) {
      e.stopImmediatePropagation();
      hideAnim($('adc'));
    }
  },
  true
);
