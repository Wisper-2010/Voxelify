/* ─── Модерация, категории, ветки, поиск, эмодзи, файлы в каналах ─── */
/* ================= #Модерация везде, админы видят все серверы, жалобы на сообщения, экран с телефона ================= */
const isStaffMod = () => ADM === 'owner' || ADM === 'admin' || ADM === 'mod';
async function modW(uid, o, msg) {
  try {
    await FB.db
      .collection('mod')
      .doc(uid)
      .set({ ...o, by: myUid(), at: Date.now() }, { merge: true });
    MOD[uid] = { ...(MOD[uid] || {}), ...o };
    if (window.ADC && ADC.mod) ADC.mod[uid] = { ...(ADC.mod[uid] || {}), ...o };
    toast(tr(msg || 'Saved'));
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
/* пункты модерации для человека, где бы он ни показался */
async function modItems(uid) {
  if (!uid || !isStaffMod()) return [];
  const self = uid === myUid(),
    m = (await modGet(uid, true)) || {},
    big = ADM === 'owner' || ADM === 'admin',
    it = [{ sep: 1 }];
  if (self) return [];
  if (m.role === 'owner') return [];
  if (ADM === 'owner') it.push({ ic: 'crown', l: tr('Give a donor status'), f: () => dngOpen(uid) });
  if (big)
    it.push({
      ic: 'verified',
      l: tr(m.verified ? 'Remove the check mark' : 'Give the check mark'),
      f: () => modW(uid, { verified: !m.verified }, m.verified ? 'Check mark removed' : 'Check mark given')
    });
  if (big || myStaff() === 'hmod')
    it.push({
      ic: 'warn',
      l: m.scam ? tr('Remove SCAM') : 'SCAM',
      danger: 1,
      f: () =>
        ask(
          m.scam ? 'Remove the SCAM mark from this profile?' : 'Mark this profile as SCAM?',
          () => modW(uid, { scam: !m.scam }, m.scam ? 'Saved' : 'Marked as SCAM'),
          m.scam ? 'Remove' : 'SCAM',
          true
        )
    });
  it.push({
    ic: 'x',
    l: tr(m.ban ? 'Unban' : 'Ban'),
    danger: 1,
    f: () => {
      if (m.ban) {
        modW(uid, { ban: false, reason: '' }, 'Unbanned');
        return;
      }
      ask('Ban this profile?', () => modW(uid, { ban: true, reason: '' }, 'Banned'), 'Ban', true);
    }
  });
  if (ADM === 'owner') {
    it.push(
      {
        ic: 'friendb',
        l: tr(m.friend ? 'Take “Knows the founder” away' : 'Give “Knows the founder”'),
        f: () => modW(uid, { friend: !m.friend })
      },
      {
        ic: 'firstb',
        l: tr(m.first ? 'Take “One of the first” away' : 'Give “One of the first”'),
        f: () => modW(uid, { first: !m.first })
      },
      {
        ic: 'helpb',
        l: tr(isHelper(m) ? 'Take “Project helper” away' : 'Give “Project helper”'),
        f: () => modW(uid, helpSet(m, !isHelper(m)))
      },
      {
        ic: 'crown',
        l: tr('Open in the console'),
        f: async () => {
          await adcOpen();
          adcPick(uid);
        }
      }
    );
  }
  return it;
}
/* меню человека по аватару или имени: написать, позвонить, профиль и пункты команды Voxelify */
async function modMenu(uid, x, y, extra) {
  const team = await modItems(uid);
  showMenu(x, y, [...personItems(uid), ...(extra || []), { ic: 'user', l: tr('Profile'), f: () => pubOpen(uid) }, ...team]);
}
document.addEventListener('contextmenu', async e => {
  if (e.target.closest('input,textarea,#svl,#tgmem,#cm')) return;
  const b = e.target.closest('[data-uid],[data-chp],[data-svu]');
  if (!b) return;
  const uid = b.dataset.uid || b.dataset.chp || b.dataset.svu;
  if (!uid || !fbOn()) return;
  e.preventDefault();
  if (b.dataset.svu && !$('svd').hidden) {
    svUser(uid, e.clientX, e.clientY);
    return;
  }
  modMenu(uid, e.clientX, e.clientY);
});
/* комната: ведущий может выгнать; админы видят остальное */
async function handleUid(h) {
  if (!h) return '';
  try {
    const d = await FB.db.collection('handles').doc(h).get();
    return d.exists ? (d.data() || {}).uid || '' : '';
  } catch (e) {
    return '';
  }
}
$('togb').addEventListener('contextmenu', async e => {
  const r = e.target.closest('#tgmem .tgm');
  if (!r || !T) return;
  e.preventDefault();
  const L = T.role === 'host' ? togMembers() : T.members || [],
    i = [...$('tgmem').querySelectorAll('.tgm')].indexOf(r),
    m = L[i];
  if (!m || m.id === togMyId()) return;
  const x = e.clientX,
    y = e.clientY,
    extra = [];
  if (T.role === 'host' && m.id !== 'host')
    extra.push({
      ic: 'userx',
      l: tr('Kick from the room'),
      danger: 1,
      f: () => {
        T.kick = T.kick || new Set();
        if (m.p.h) T.kick.add(m.p.h);
        togDrop(m.id);
        toast(tr('Kicked from the room'));
      }
    });
  const uid = fbOn() ? await handleUid(m.p.h) : '';
  if (uid) modMenu(uid, x, y, extra);
  else if (extra.length) showMenu(x, y, extra);
});
const togRoomDraw49 = togRoomDraw;
togRoomDraw = function () {
  togRoomDraw49();
  if (T && T.role === 'host' && T.kick) for (const [id, p] of T.peers) if (p.prof && T.kick.has(p.prof.h)) togDrop(id);
};

/* #админы открывают любой сервер: по умолчанию только чтение, с правами модератора */
SV.adm = new Set();
function svGA(s, p) {
  return ADM === 'owner' || ADM === 'admin' || (ADM === 'mod' && p !== 'adm' && p !== 'ch');
}
function svAdmOpen(s) {
  if (!isStaffMod()) return;
  SV.adm.add(s);
  svStart();
  svOn(s);
  showAnim($('svd'));
  const t0 = Date.now(),
    w = setInterval(() => {
      if (svD(s)) {
        clearInterval(w);
        svPick(s);
      } else if (Date.now() - t0 > 8000) {
        clearInterval(w);
        toast(tr('Not allowed.'));
      }
    }, 150);
}
function svAdmClose(s) {
  SV.adm.delete(s);
  svOff(s);
  svDraw();
}
vxDlg('sva', 'All servers', '', true);
async function svAll() {
  showAnim($('sva'));
  const B = $('svab');
  B.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  try {
    const q = await FB.db.collection('sv').orderBy('at', 'desc').limit(150).get(),
      L = q.docs.map(d => ({ id: d.id, ...d.data() })),
      U = {};
    await Promise.all([...new Set(L.map(x => x.own))].map(async u => (U[u] = (await userGet(u)) || {})));
    B.innerHTML = `<input id="svaq" class="num txt" placeholder="${esc(tr('Search'))}"><div id="sval">${L.map(x => `<button class="svu" data-sva2="${esc(x.id)}" data-n="${esc(String(x.n || '').toLowerCase())}"><span class="svi">${svPic(x, 34)}</span><span><b>${esc(x.n || '')}</b><small>${esc(trf('Owner: {name}', { name: (U[x.own].name || '?') + ' @' + (U[x.own].handle || '') }))} · ${esc(new Date(+x.at || 0).toLocaleDateString(cfg.lang))}</small></span></button>`).join('') || `<p class="hint">${esc(tr('No servers yet.'))}</p>`}</div>`;
  } catch (e) {
    B.innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}
$('svab').addEventListener('click', e => {
  const b = e.target.closest('[data-sva2]');
  if (b) {
    vxHide('sva');
    hideAnim($('prof'));
    svAdmOpen(b.dataset.sva2);
  }
});
$('svab').addEventListener('input', e => {
  if (e.target.id !== 'svaq') return;
  const q = e.target.value.trim().toLowerCase();
  $('sval')
    .querySelectorAll('[data-sva2]')
    .forEach(b => (b.hidden = !!q && !b.dataset.n.includes(q)));
});

/* #жалобы на сообщения: люди присылают, команда решает */
async function msgReport(o) {
  const r = prompt(tr('What is wrong with this message? (optional)'), '');
  if (r === null) return;
  try {
    await FB.db.collection('reports').add({ kind: 'msg', by: myUid(), at: Date.now(), reason: String(r).slice(0, 200), ...o });
    toast(tr('Thanks! The administration will look at it.'));
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
/* пожаловаться на сообщение сервера */
function svReport(m) {
  msgReport({
    where: 'sv',
    path: 'sv/' + SV.sid + '/c/' + SV.cid + '/m/' + m.id,
    sid: SV.sid,
    from: m.from,
    text: String(m.text || (m.img ? '[photo]' : '[sticker]')).slice(0, 500)
  });
}
vxDlg('mrd', 'Reports on people and messages', '', true);
async function mrOpen() {
  showAnim($('mrd'));
  const B = $('mrdb');
  B.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  try {
    const q = await FB.db.collection('reports').where('kind', 'in', ['msg', 'user']).limit(80).get(),
      L = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.at - a.at),
      U = {};
    await Promise.all([...new Set(L.flatMap(r => [r.from, r.by]))].map(async u => (U[u] = (await userGet(u)) || {})));
    B.innerHTML =
      L.map(
        r =>
          `<div class="mrr" data-r="${esc(r.id)}"><p><b>${esc(U[r.from].name || '?')}</b> <small>@${esc(U[r.from].handle || '')} · ${esc(tr(r.kind === 'user' ? 'Profile report' : r.where === 'sv' ? 'Server' : 'Private chat'))} · ${hhmm(r.at)}</small></p>${r.text ? `<blockquote>${esc(r.text)}</blockquote>` : ''}${r.reason ? `<small class="hint">${esc(trf('Reason: {r}', { r: r.reason }))} — ${esc(U[r.by].name || '?')}</small>` : ''}<div class="rb wrap">${r.kind === 'user' ? '' : `<button class="tg danger" data-mr="del">${esc(tr('Delete the message'))}</button>`}<button class="tg" data-mr="user">${esc(tr('The author'))}</button>${r.where === 'sv' && r.sid ? `<button class="tg" data-mr="open">${esc(tr('Open the server'))}</button>` : ''}<button class="g" data-mr="x" aria-label="${esc(tr('Dismiss'))}">${ico('x')}</button></div></div>`
      ).join('') || `<p class="hint">${esc(tr('No reports.'))}</p>`;
    B._L = L;
  } catch (e) {
    B.innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}
$('mrdb').addEventListener('click', async e => {
  const b = e.target.closest('[data-mr]');
  if (!b) return;
  const r = ($('mrdb')._L || []).find(x => x.id === b.closest('[data-r]').dataset.r);
  if (!r) return;
  const k = b.dataset.mr,
    R = FB.db.collection('reports').doc(r.id);
  try {
    if (k === 'del') {
      if (/^(chats\/[\w-]+\/m|sv\/[\w-]+\/c\/[\w-]+\/m)\/[\w-]+$/.test(r.path)) await FB.db.doc(r.path).delete();
      await R.delete();
      toast(tr('Deleted'));
      mrOpen();
    } else if (k === 'x') {
      await R.delete();
      mrOpen();
    } else if (k === 'user') {
      const q = b.getBoundingClientRect();
      modMenu(r.from, q.left, q.bottom);
    } else if (k === 'open') {
      vxHide('mrd');
      svAdmOpen(r.sid);
    }
  } catch (x) {
    toast(tr('Not allowed.'));
  }
});
/* кнопки для команды */
$('hubadc').insertAdjacentHTML(
  'afterend',
  `<button id="hubsva" hidden>${ico('server')}${esc(tr('All servers'))}<small>${esc(tr('For the team'))}</small></button><button id="hubmr" hidden>${ico('warn')}${esc(tr('Reports on people and messages'))}<small>${esc(tr('For the team'))}</small></button>`
);
$('hubsva').onclick = () => {
  hideAnim($('prof'));
  svAll();
};
$('hubmr').onclick = () => {
  hideAnim($('prof'));
  mrOpen();
};

/* #экран с телефона: браузеры на телефонах не умеют снимать экран, вместо него задняя камера */
const meScr49 = meScr;
meScr = async function (on) {
  if (!on && window.vxDesk && vxDesk.point) vxDesk.point(null);
  if (!on || (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)) return meScr49(on);
  try {
    ME.scr = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
  } catch (e) {
    toast(tr('No access to the camera'));
    return false;
  }
  toast(tr('Phones don’t let websites show the screen, so the back camera is shown. To show the screen, use a computer.'));
  ME.scr.getVideoTracks()[0].onended = () => meScr(false);
  mePush();
  return true;
};
/* ================= #Категории каналов, «печатает…», медленный режим ================= */
/* #категории: внутри каналы обоих видов, сворачиваются нажатием */
const svCatL = s => Object.entries((svD(s) || {}).cats || {}).sort((a, b) => (a[1].o || 0) - (b[1].o || 0)),
  svFold = () => libR('voxelify-svfold', {});
/* категории каналов по порядку */
function svCats(row, vrow, add) {
  const s = SV.sid,
    cats = svCatL(s),
    has = c => !!(svD(s).cats || {})[c],
    free = t => svChs(s, t).filter(([, x]) => !x.cat || !has(x.cat)),
    F = svFold(),
    can = svCan('ch');
  const plus = (t, c) =>
    can
      ? `<button class="g" data-sva="${t}" data-cat="${esc(c || '')}" aria-label="${esc(tr('Add a channel'))}">${ico('plus')}</button>`
      : '';
  let h = `<h4>${esc(tr('Text channels'))}${plus('cht', '')}</h4>${free('t').map(row).join('')}<h4>${esc(tr('Voice channels'))}${plus('chv', '')}</h4>${free('v').map(vrow).join('')}`;
  for (const [id, c] of cats) {
    const shut = !!F[s + '/' + id],
      inT = svChs(s, 't').filter(([, x]) => x.cat === id),
      inV = svChs(s, 'v').filter(([, x]) => x.cat === id),
      un = inT.some(([k]) => svUnread(s, k));
    h += `<h4 class="svcat${shut ? ' shut' : ''}${un && shut ? ' un' : ''}" data-cat="${esc(id)}"><span data-svcf="${esc(id)}" role="button" tabindex="0"><i class="cv">▾</i> ${esc(c.n)}</span>${can ? `<span class="svcb"><button class="g" data-svcg="${esc(id)}" aria-label="${esc(tr('Edit'))}">${ico('gear')}</button>${plus('cht', id)}</span>` : ''}</h4>${
      shut
        ? inT
            .filter(([k]) => k === SV.cid)
            .map(row)
            .join('') +
          inV
            .filter(([k]) => SVV.ch === k && SVV.sid === s)
            .map(vrow)
            .join('')
        : inT.map(row).join('') + inV.map(vrow).join('')
    }`;
  }
  return h;
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('#svc [data-sva="cht"],#svc [data-sva="chv"]');
    if (b) SV.newCat = b.dataset.cat || '';
  },
  true
);
$('svd').addEventListener(
  'click',
  e => {
    const f = e.target.closest('[data-svcf]'),
      g = e.target.closest('[data-svcg]');
    if (f) {
      const k = SV.sid + '/' + f.dataset.svcf,
        o = svFold();
      o[k] ? delete o[k] : (o[k] = 1);
      libW('voxelify-svfold', o);
      svDraw();
    } else if (g) {
      e.stopPropagation();
      const id = g.dataset.svcg,
        r = g.getBoundingClientRect(),
        cats = JSON.parse(JSON.stringify(svD().cats || {})),
        up = o =>
          svRef(SV.sid)
            .update(o)
            .then(() => svLog('channel', '', 'cats'))
            .catch(svErr);
      showMenu(r.left, r.bottom, [
        {
          ic: 'edit',
          l: tr('Rename'),
          f: () =>
            svAsk(
              'Category',
              '',
              'Name',
              n => {
                cats[id].n = n.slice(0, 30);
                up({ cats });
              },
              30
            )
        },
        {
          ic: 'plus',
          l: tr('Add a voice channel'),
          f: () => {
            SV.newCat = id;
            svAskCh('chv');
          }
        },
        {
          ic: 'undo',
          l: tr('Move up'),
          f: () => {
            const L = svCatL(SV.sid).map(x => x[0]),
              i = L.indexOf(id);
            if (i > 0) {
              [L[i - 1], L[i]] = [L[i], L[i - 1]];
              L.forEach((k, j) => (cats[k].o = j + 1));
              up({ cats });
            }
          }
        },
        { sep: 1 },
        {
          ic: 'trash',
          l: tr('Delete the category'),
          danger: 1,
          f: () =>
            ask(
              'Delete the category? Its channels stay.',
              () => {
                const ch = JSON.parse(JSON.stringify(svD().ch || {}));
                for (const k in ch) if (ch[k].cat === id) delete ch[k].cat;
                delete cats[id];
                up({ cats, ch });
              },
              'Delete'
            )
        }
      ]);
    }
  },
  true
);
/* окно нового канала; у текстового можно сразу выбрать форум */
function svAskCh(k) {
  SV.newFo = false;
  svAsk('Add a channel', '', 'Name', svAddCh(k));
  if (k !== 'cht') return;
  $('svqi').insertAdjacentHTML(
    'afterend',
    vxSw('svqfo', false, 'Forum', 'Every message here becomes a topic with its own replies')
  );
  const b = $('svqfo');
  b.onclick = e => {
    e.stopPropagation();
    SV.newFo = !SV.newFo;
    b.setAttribute('aria-checked', SV.newFo);
    b.querySelector('.adsw').classList.toggle('on', SV.newFo);
  };
}
/* добавить канал */
function svAddCh(k) {
  return async n => {
    const ch = JSON.parse(JSON.stringify(svD().ch || {}));
    if (Object.keys(ch).length >= 60) return;
    const c = svId(6);
    ch[c] = {
      n: n.slice(0, 40),
      t: k === 'cht' ? 't' : 'v',
      o: Object.keys(ch).length + 1,
      ...(k === 'cht' && SV.newFo ? { fo: 1 } : {}),
      ...(SV.newCat && (svD().cats || {})[SV.newCat] ? { cat: SV.newCat } : {})
    };
    SV.newCat = '';
    try {
      await svRef(SV.sid).update({ ch });
      svLog('chadd', '', '#' + ch[c].n);
    } catch (x) {
      svErr(x);
    }
  };
}
/* добавить категорию */
function svAddCat() {
  svAsk(
    'Add a category',
    '',
    'Name',
    async n => {
      const cats = JSON.parse(JSON.stringify(svD().cats || {}));
      if (Object.keys(cats).length >= 20) return;
      cats[svId(6)] = { n: n.slice(0, 30), o: Object.keys(cats).length + 1 };
      try {
        await svRef(SV.sid).update({ cats });
        svLog('channel', '', 'cats');
      } catch (x) {
        svErr(x);
      }
    },
    30
  );
}
const svCatSel = (c, ch) =>
  svCatL(SV.sid).length
    ? `<label class="fld"><span>${esc(tr('Category'))}</span><select id="scat" class="num txt"><option value="">${esc(tr('None'))}</option>${svCatL(
        SV.sid
      )
        .map(([k, x]) => `<option value="${esc(k)}"${ch.cat === k ? ' selected' : ''}>${esc(x.n)}</option>`)
        .join('')}</select></label>`
    : '';
const SLOW = [0, 5, 10, 15, 30, 60, 120, 300, 600, 900],
  /* пауза словами: «15 с», «5 мин»; остаток часами: «40 с», «4:05» */
  svSlN = v => (v < 60 ? trf('{n} s', { n: v }) : trf('{n} min', { n: v / 60 })),
  svSlT = n => (n < 60 ? trf('{n} s', { n }) : Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'));
const svSlowSel = ch =>
  ch.t === 't'
    ? `<label class="fld"><span>${esc(tr('Slow mode'))}</span><select id="ssl" class="num txt">${SLOW.map(v => `<option value="${v}"${(+ch.sl || 0) === v ? ' selected' : ''}>${esc(v ? svSlN(v) : tr('Off'))}</option>`).join('')}</select></label>`
    : '';

/* #медленный режим: в приложении; на тех, кто управляет сообщениями, не действует */
SV.sl = {};
const svSlow = (c = SV.cid, s = SV.sid) => {
  const sl = +(((svD(s) || {}).ch || {})[c] || {}).sl || 0;
  return sl && !svCan('msg', s) ? sl : 0;
};
/* сколько ждать после своего последнего сообщения. Время берём и из самих сообщений: перезагрузка и другое устройство отсчёт не сбрасывают */
const svSlWait = (sl, k, list) => {
  const now = Date.now(),
    at = Math.max(SV.sl[k] || 0, ...(list || []).filter(m => m.from === SV.uid && +m.at <= now).map(m => +m.at));
  return sl ? Math.max(0, at + sl * 1000 - now) / 1000 : 0;
};
/* сколько секунд ещё ждать; 0 — можно писать */
const svSlowLeft = () => Math.ceil(svSlWait(svSlow(), SV.sid + '/' + SV.cid, SV.msgs));
/* то же для открытой ветки: у неё свой отсчёт */
const svThLeft = () =>
  SV.th ? Math.ceil(svSlWait(svSlow(SV.th.c, SV.th.s), SV.th.s + '/' + SV.th.c + '/t/' + SV.th.id, SV.thm)) : 0;
/* Медленный режим. Все шаги по порядку */
function svSlowUI() {
  svSlowUIMain();
  /* кольцо с секундами в поле ввода */
  try {
    svSlChip();
  } catch (e) {}
}
/* основа: медленный режим */
function svSlowUIMain() {
  clearInterval(SV.slt);
  const t = $('svt');
  if (!t) return;
  const sl = (SV.slNow = svSlow()),
    f = () => {
      const left = svSlowLeft();
      t.placeholder = sl
        ? left > 0
          ? trf('Slow mode: wait {t}', { t: svSlT(left) })
          : trf('Message · slow mode: {t}', { t: svSlN(sl) })
        : tr('Message');
      if (left <= 0 && sl) clearInterval(SV.slt);
    };
  f();
  if (sl) SV.slt = setInterval(f, 1000);
}

/* #«печатает…»: одна маленькая запись на канал; метка живёт 6 секунд */
$('svsay').insertAdjacentHTML('beforebegin', '<div id="svty" aria-live="polite"></div>');
const svTyRef = () => svRef(SV.sid).collection('ty').doc(SV.cid);
SV.tyAt = 0;
SV.ty = {};
function svTyOff() {
  if (!SV.tyAt || !SV.cid) return;
  SV.tyAt = 0;
  svTyRef()
    .update({ [SV.uid]: firebase.firestore.FieldValue.delete() })
    .catch(() => {});
}
$('svt').addEventListener('input', () => {
  if (!SV.cid || !$('svt').value.trim() || Date.now() - SV.tyAt < 3500) return;
  SV.tyAt = Date.now();
  svTyRef()
    .set({ [SV.uid]: Date.now() }, { merge: true })
    .catch(() => {});
});
function svTyDraw() {
  const b = $('svty');
  if (!b) return;
  const now = Date.now(),
    L = Object.entries(SV.ty || {})
      .filter(([u, t]) => u !== SV.uid && now - (+t || 0) < 6000)
      .map(([u]) => svU(u).name || '…');
  b.innerHTML = L.length
    ? `<span class="tyd"><i></i><i></i><i></i></span>${esc(L.length === 1 ? trf('{a} is typing…', { a: L[0] }) : L.length === 2 ? trf('{a} and {b} are typing…', { a: L[0], b: L[1] }) : trf('{n} people are typing…', { n: L.length }))}`
    : '';
}
setInterval(() => {
  if (!$('svd').hidden) svTyDraw();
}, 1500);
/* «печатает…» и медленный режим */
function svListenTyping() {
  const s = SV.sid,
    c = SV.cid;
  if (SV.tyU) SV.tyU();
  SV.ty = {};
  svTyDraw();
  svSlowUI();
  SV.tyU = svRef(s)
    .collection('ty')
    .doc(c)
    .onSnapshot(
      d => {
        if (SV.sid !== s || SV.cid !== c) return;
        SV.ty = d.exists ? d.data() : {};
        svTyDraw();
      },
      () => {}
    );
}
/* убрать «печатает…» */
function svCloseTyping() {
  svTyOff();
  if (SV.tyU) {
    SV.tyU();
    SV.tyU = null;
  }
  SV.ty = {};
  const b = $('svty');
  if (b) b.innerHTML = '';
}
/* ================= #Ветки, поиск, эмодзи сервера, файлы и голос в каналах ================= */
const svMRef = (id, s, c) =>
  svRef(s || SV.sid)
    .collection('c')
    .doc(c || SV.cid)
    .collection('m')
    .doc(id);
/* #файлы: куски до 450 КБ рядом с каналом */
$('svpic').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="svfile" aria-label="${esc(tr('Send a file'))}">${ico('file')}</button><input type="file" id="svff" hidden>`
);
$('svsend').insertAdjacentHTML(
  'beforebegin',
  `<button class="g" id="svmic" aria-label="${esc(tr('Record a voice message'))}">${ico('mic')}</button>`
);
$('svfile').onclick = () => $('svff').click();
$('svff').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) svFile(f);
};
async function svFile(f) {
  /* большой файл уходит прямо с устройства на устройство */
  const p2p = f && (await xfShareMsg(f));
  if (p2p) {
    await svSend({ file: p2p });
    return;
  }
  if (/^image\//.test(f.type) && f.size < 8e6) {
    svImg(f);
    return;
  }
  if (f.size > FMAX) {
    toast(trf('Files up to {n} MB', { n: 5 }));
    return;
  }
  const s = SV.sid,
    c = SV.cid;
  if (!s || !c || !svWrite(c)) return;
  const b64 = (await blobUrl64(f)).split(',')[1] || '',
    n = Math.max(1, Math.ceil(b64.length / FPART)),
    mid = Date.now().toString(36) + svId(4),
    C = svRef(s).collection('c').doc(c).collection('f');
  toast(trf('Sending “{n}”… {p}%', { n: f.name, p: 0 }));
  try {
    for (let i = 0; i < n; i++) {
      await C.doc(mid + '_' + i).set({ from: SV.uid, mid, i, d: b64.slice(i * FPART, (i + 1) * FPART), at: Date.now() });
      if (n > 1) toast(trf('Sending “{n}”… {p}%', { n: f.name, p: Math.round(((i + 1) / n) * 100) }));
    }
    await svSend({
      file: { n: String(f.name).slice(0, 120), size: f.size, type: String(f.type || '').slice(0, 80), parts: n, mid }
    });
  } catch (e) {
    svErr(e);
  }
}
$('svm').addEventListener('dragover', e => {
  if (SV.cid && svWrite(SV.cid)) {
    e.preventDefault();
    $('svm').classList.add('drop');
  }
});
$('svm').addEventListener('dragleave', () => $('svm').classList.remove('drop'));
$('svm').addEventListener('drop', e => {
  $('svm').classList.remove('drop');
  if (!SV.cid) return;
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if (f) svFile(f);
});
const SVF = {};
async function svFileGet(m) {
  /* файл лежит на устройстве отправителя */
  if (m.file.p2p) return xfPull(m.file.p2p, m.file.n);
  const k = m.file.mid;
  if (SVF[k]) return SVF[k];
  const C = svRef(SV.sid).collection('c').doc(SV.cid).collection('f'),
    P = await Promise.all(Array.from({ length: Math.min(12, +m.file.parts || 1) }, (_, i) => C.doc(k + '_' + i).get()));
  if (P.some(p => !p.exists)) throw new Error('missing');
  const bin = atob(P.map(p => p.data().d).join('')),
    u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return (SVF[k] = new File([u], m.file.n || 'file', { type: m.file.type || 'application/octet-stream' }));
}
async function svFileAct(id, act) {
  const m = [...SV.msgs, ...(SV.thm || [])].find(x => x.id === id);
  if (!m || !m.file) return;
  try {
    const f = await svFileGet(m);
    if (act === 'dl') {
      const u = URL.createObjectURL(f),
        l = document.createElement('a');
      l.href = u;
      l.download = f.name;
      document.body.appendChild(l);
      l.click();
      l.remove();
      setTimeout(() => URL.revokeObjectURL(u), 30000);
    } else if (act === 'play') {
      queue = [
        {
          id: 'sf:' + id,
          name: f.name.replace(/\.[^.]+$/, ''),
          artist: '',
          album: '',
          cover: null,
          stream: URL.createObjectURL(f),
          dur: 0,
          size: f.size,
          ct: 0,
          chat: 1
        }
      ];
      uq = [];
      play(0);
    } else if (act === 'lib') {
      await addFiles([f]);
      toast(trf('“{n}” added to the library', { n: f.name }));
    }
  } catch (e) {
    toast(tr('Couldn’t download the file. It may have been deleted.'));
  }
}
/* #голосовые: нажать микрофон — запись, ещё раз — отправить */
const SVR = { mr: null, ch: [], t0: 0, tm: 0, st: null };
async function svRec() {
  if (SVR.mr) {
    SVR.mr.stop();
    return;
  }
  if (!window.MediaRecorder) {
    toast(tr('This browser can’t record voice messages'));
    return;
  }
  try {
    SVR.st = await micGet();
  } catch (e) {
    toast(tr('No access to the microphone. Allow it in the browser settings.'));
    return;
  }
  const mime = recMime();
  SVR.mr = new MediaRecorder(SVR.st, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 });
  SVR.ch = [];
  SVR.mr.ondataavailable = e => {
    if (e.data && e.data.size) SVR.ch.push(e.data);
  };
  SVR.mr.onstop = svRecDone;
  SVR.mr.start(250);
  SVR.t0 = Date.now();
  $('svmic').classList.add('rec');
  const f = () => {
    const s = (Date.now() - SVR.t0) / 1000;
    $('svt').placeholder = '● ' + fmt(s) + ' · ' + tr('Tap the microphone to send');
    if (s >= 120) SVR.mr && SVR.mr.stop();
  };
  f();
  SVR.tm = setInterval(f, 250);
}
async function svRecDone() {
  clearInterval(SVR.tm);
  const dur = Math.round((Date.now() - SVR.t0) / 1000),
    mime = (SVR.mr && SVR.mr.mimeType) || 'audio/webm';
  if (SVR.st) SVR.st.getTracks().forEach(t => t.stop());
  SVR.mr = null;
  SVR.st = null;
  $('svmic').classList.remove('rec');
  svSlowUI();
  if (dur < 1 || !SVR.ch.length || SVR.no) {
    SVR.no = false;
    return;
  }
  const url = await blobUrl64(new Blob(SVR.ch, { type: mime.split(';')[0] }));
  SVR.ch = [];
  if (url.length > 590000) {
    toast(tr('The voice message is too long'));
    return;
  }
  svSend({ voice: url, dur });
}
$('svmic').onclick = svRec;
const svSwap = () => {
  const h = !!$('svt').value.trim();
  $('svsend').hidden = !h && !SV.ed;
  $('svmic').hidden = h;
};
$('svt').addEventListener('input', svSwap);
new MutationObserver(svSwap).observe($('svre'), { attributes: true });
setInterval(svSwap, 1000);
$('svt').addEventListener('keydown', e => {
  if (e.key === 'Escape' && SVR.mr) {
    SVR.no = true;
    SVR.mr.stop();
  }
});
const SVP2 = { a: null, id: '' };
function svVoice(id) {
  const m = [...SV.msgs, ...(SV.thm || [])].find(x => x.id === id);
  if (!m || !m.voice) return;
  if (SVP2.id === id && SVP2.a) {
    SVP2.a.paused ? SVP2.a.play().catch(() => {}) : SVP2.a.pause();
    return;
  }
  if (SVP2.a) SVP2.a.pause();
  SVP2.id = id;
  SVP2.a = new Audio(m.voice);
  const u = () =>
    document.querySelectorAll('[data-svvm]').forEach(b => {
      const on = b.dataset.svvm === SVP2.id && !SVP2.a.paused;
      b.innerHTML = ico(on ? 'pause' : 'play');
      const p = b.parentNode.querySelector('.vmbar i');
      if (p)
        p.style.width =
          (b.dataset.svvm === SVP2.id && SVP2.a.duration && isFinite(SVP2.a.duration)
            ? (SVP2.a.currentTime / SVP2.a.duration) * 100
            : 0) + '%';
    });
  SVP2.a.ontimeupdate = SVP2.a.onplay = SVP2.a.onpause = u;
  SVP2.a.onended = () => {
    SVP2.id = '';
    u();
  };
  SVP2.a.play().catch(() => toast(tr('Couldn’t play the file')));
}
/* как выглядит сообщение с файлом, голосом или веткой */
/* Дополнения к сообщениям в канале и в ветке. Все шаги по порядку */
function svExtra(box, list) {
  svExtraMain(box, list);
  /* карточки треков */
  svExtraTracks(box, list);
  /* опросы, списки дел и новости */
  svExtraPolls(box, list);
  /* круглые видео */
  svExtraRound(box, list);
  /* кнопка «Комментировать» */
  svExtraComments(box, list);
  /* сообщения заблокированных скрыты */
  svExtraBlocked(box, list);
}
/* основа: дополнения к сообщениям в канале и в ветке */
function svExtraMain(box, list) {
  for (const m of list) {
    const el = box.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    const tx = el.querySelector('.svtx');
    if (m.voice && /^data:audio\/[\w.+-]+;base64,/.test(m.voice) && tx)
      tx.outerHTML = `<span class="chvm svvm"><button class="vmb" data-svvm="${esc(m.id)}" aria-label="${esc(tr('Play'))}">${ico('play')}</button><span class="vmw">${vmBars(m.id)}<span class="vmbar"><i></i></span></span><small class="vmd">${fmt(+m.dur || 0)}</small></span>`;
    else if (m.file && m.file.mid && tx) {
      const f = m.file,
        au = isAud(f.type) || isAud(f.n);
      tx.outerHTML = `<span class="chfile"><span class="fic">${ico(au ? 'note' : 'file')}</span><span class="fin"><b>${esc(f.n || 'file')}</b><small>${kb(+f.size || 0)}</small></span><span class="fbt">${au ? `<button class="g" data-svfa="play" data-fm="${esc(m.id)}" aria-label="${esc(tr('Play'))}">${ico('play')}</button><button class="g" data-svfa="lib" data-fm="${esc(m.id)}" aria-label="${esc(tr('Add to library'))}">${ico('plus')}</button>` : ''}<button class="g" data-svfa="dl" data-fm="${esc(m.id)}" aria-label="${esc(tr('Download'))}">${ico('dl')}</button></span></span>`;
    }
    if (+m.tn && box === $('svl')) {
      const d = el.querySelector(':scope>div:nth-child(2)');
      if (d)
        d.insertAdjacentHTML(
          'beforeend',
          `<button class="svthb" data-svth="${esc(m.id)}">${ico('chat')} ${esc(trf('{n} replies in the thread', { n: +m.tn }))} · ${hhmm(m.tl)}</button>`
        );
    }
  }
  svEmoFill(box);
}
/* файлы и карточки, переход к найденному сообщению */
function svMsgsExtra() {
  svExtra($('svl'), SV.msgs);
  svMsgsJump();
}
/* перейти к сообщению, найденному поиском */
function svMsgsJump() {
  if (SV.jump) {
    const x = $('svl').querySelector(`[data-m="${CSS.escape(SV.jump)}"]`);
    if (x) {
      SV.jump = '';
      x.scrollIntoView({ block: 'center', behavior: srMo() });
      vxHit(x);
    }
  }
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('#svd [data-svvm],#svd [data-svfa],#svd [data-svth]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.svvm) svVoice(b.dataset.svvm);
    else if (b.dataset.svfa) svFileAct(b.dataset.fm, b.dataset.svfa);
    else svThOpen(b.dataset.svth);
  },
  true
);

/* #ветки: разговор под одним сообщением */
SV.thm = [];
/* открыть ветку сообщения */
function svThOpen(mid) {
  const m = SV.msgs.find(x => x.id === mid);
  if (!m) return;
  if (SV.thu) SV.thu();
  SV.th = {
    id: mid,
    from: m.from,
    text: m.text || (m.img ? tr('Photo') : m.file ? m.file.n : m.voice ? tr('Voice message') : tr('sticker')),
    m,
    s: SV.sid,
    c: SV.cid,
    lim: 100
  };
  SV.thm = [];
  SV.pane = 'th';
  svDraw();
  svThListen();
}
/* следить за ответами: самые новые, а по кнопке — и более ранние */
function svThListen() {
  const th = SV.th,
    mid = th.id;
  if (SV.thu) SV.thu();
  SV.thu = svMRef(mid, th.s, th.c)
    .collection('t')
    .orderBy('at')
    .limitToLast(th.lim)
    .onSnapshot(
      q => {
        if (!SV.th || SV.th.id !== mid) return;
        SV.thm = q.docs.map(d => ({ id: d.id, ...d.data() }));
        svThDraw();
      },
      e => {}
    );
}
/* Ветка сообщения. Все шаги по порядку */
function svThDraw() {
  svThDrawMain();
  /* карточки ссылок и число ответов */
  svThLinks();
  svThSlowUI();
}
/* первое сообщение ветки целиком: у записи форума ещё заголовок, обложка и метки */
function svThHead() {
  const H = $('svthh');
  if (!H || !SV.th) return;
  const m = (SV.msgs || []).find(x => x.id === SV.th.id) || SV.th.m,
    fo = svIsFo(SV.th.c, SV.th.s),
    p = fo ? foParse(m) : null,
    body = fo ? [p.body, p.tk].filter(Boolean).join('\n') : String(m.text || ''),
    pic = m.img && /^data:image\/(jpeg|png|webp);base64,/.test(m.img) ? m.img : '',
    lk = lpUrl(m.text),
    h = `<span class="fomet">${svAv(m.from, 22)}<b>${esc(svU(m.from).name || '')}</b><small>${esc(hhmm(m.at))}</small>${m.ed ? edTag(m.ed) : ''}</span>${
      fo ? `<h3 class="svtx">${svLink(p.ti.replace(TAGRX, ' ').trim() || foTitle(m))}</h3>` : ''
    }${pic ? `<span class="chimg"><img src="${pic}" alt=""></span>` : ''}${body ? `<div class="svtx">${svLink(body)}</div>` : fo || pic ? '' : `<p>${esc(SV.th.text)}</p>`}${
      fo && p.tags.length ? `<span class="fotg">${p.tags.map(t => `<i>#${esc(t)}</i>`).join('')}</span>` : ''
    }${lk ? lpCard(lk, false) : ''}`;
  if (H._h === h) return;
  H._h = h;
  H.innerHTML = h;
  H.querySelectorAll('.vxlp.ld').forEach(lpWatch);
  splKeep(H);
}
/* медленный режим в поле ветки */
function svThSlowUI() {
  clearInterval(SV.thsl);
  const f = () => {
    const t = $('svtht'),
      n = svThLeft();
    if (t) t.placeholder = n > 0 ? trf('Slow mode: wait {t}', { t: svSlT(n) }) : tr('Reply in the thread');
    if (!t || n <= 0) clearInterval(SV.thsl);
  };
  if (svThLeft() > 0) SV.thsl = setInterval(f, 1000);
  f();
}
/* основа: ветка */
function svThDrawMain() {
  const B = $('svthl');
  if (!B || !SV.th) return;
  const near = B.scrollHeight - B.scrollTop - B.clientHeight < 100;
  B.innerHTML =
    (SV.thm.length >= SV.th.lim ? `<button class="tg svmore" data-thmore>${esc(tr('Earlier messages'))}</button>` : '') +
    (SV.thm
      .map(
        m =>
          `<div class="svmg" data-m="${esc(m.id)}"><span data-svu="${esc(m.from)}">${svAv(m.from, 30)}</span><div><div class="svnm"><b style="${svCol(m.from) ? 'color:' + svCol(m.from) : ''}">${esc(svU(m.from).name || '')}</b><small>${hhmm(m.at)}</small></div>${m.img && /^data:image\/(jpeg|png|webp);base64,/.test(m.img) ? `<span class="chimg"><img src="${m.img}" alt=""></span>` : m.stk && STKR[m.stk] ? `<span class="chstk">${STKR[m.stk]}</span>` : `<span class="svtx">${svLink(m.text || '')}${m.ed ? edTag(m.ed) : ''}</span>`}</div>${m.from === SV.uid || svCan('msg') ? `<button class="g svthx" data-thx="${esc(m.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button>` : ''}</div>`
      )
      .join('') || `<p class="hint chemp">${esc(tr('Nothing found'))}</p>`);
  svExtra(B, SV.thm);
  splKeep(B);
  if (near) B.scrollTop = B.scrollHeight;
}
/* ветка сообщения в боковом окне */
function svPaneThread() {
  const P = $('svp');
  P.hidden = false;
  if ($('svthl') && P.dataset.th === SV.th.id) return;
  P.dataset.th = SV.th.id;
  P.innerHTML = `<div class="svn"><b>${esc(tr('Thread'))}</b><button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="svthh" id="svthh" data-m="${esc(SV.th.id)}"></div><div class="svml" id="svthl"></div><div class="svths">${svWrite(SV.th.c, SV.th.s) || svCmtOk(SV.th.c) ? `<textarea id="svtht" rows="1" class="num txt" maxlength="2000" placeholder="${esc(tr('Reply in the thread'))}"></textarea><button id="svthsend" aria-label="${esc(tr('Send'))}">${ico('send')}</button>` : ''}</div>`;
  svThHead();
  svThDraw();
}
/* ветку закрыли: больше не следим за ней */
function svPaneThreadEnd() {
  if (!SV.thu) return;
  SV.thu();
  SV.thu = null;
  SV.th = null;
  $('svp').dataset.th = '';
}
/* ответить в ветке */
async function svThSay() {
  const t = $('svtht'),
    v = (t.value || '').trim().slice(0, 2000);
  if (!v || !SV.th) return;
  /* те же правила, что и в канале: автомодерация и медленный режим */
  const wait = svThLeft(),
    why = wait > 0 ? trf('Slow mode: wait {t}', { t: svSlT(wait) }) : svAmod({ text: v });
  if (why) {
    toast(why);
    return;
  }
  t.value = '';
  const at = Date.now(),
    th = SV.th;
  try {
    const B = FB.db.batch();
    B.set(
      svMRef(th.id, th.s, th.c)
        .collection('t')
        .doc(at.toString(36) + svId(4)),
      { from: SV.uid, at, text: v }
    );
    B.update(svMRef(th.id, th.s, th.c), { tn: firebase.firestore.FieldValue.increment(1), tl: at });
    await B.commit();
    SV.sl[th.s + '/' + th.c + '/t/' + th.id] = at;
    svThSlowUI();
    if (th.from !== SV.uid) pushTo(th.from, th.s, 'msg', { c: th.c, men: 1 });
  } catch (e) {
    t.value = v;
    svErr(e);
  }
}
$('svp').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#svthsend,[data-thx],[data-thmore]');
    if (!b) return;
    e.stopPropagation();
    if (b.id === 'svthsend') svThSay();
    else if ('thmore' in b.dataset) {
      SV.th.lim += 100;
      svThListen();
    } else {
      const m = (SV.thm || []).find(x => x.id === b.dataset.thx);
      svMRef(SV.th.id, SV.th.s, SV.th.c)
        .collection('t')
        .doc(b.dataset.thx)
        .delete()
        .then(() => {
          if (m && m.from !== SV.uid) svLog('del', m.from, m.text || '');
        })
        .catch(svErr);
    }
  },
  true
);
$('svp').addEventListener('keydown', e => {
  if (e.target.id === 'svtht' && e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) {
    e.preventDefault();
    svThSay();
  }
});

/* #поиск: сам поиск по серверу живёт в 56-links-search.js */
function svSearchPane() {
  SV.pane = 'sr';
  svDraw();
}
/* кнопка поиска */
function svDrawSearchBtn() {
  const h = $('svh');
  if (h && SV.cid && !h.querySelector('[data-sva="srch"]')) {
    const p = h.querySelector('[data-sva="pins"]');
    if (p)
      p.insertAdjacentHTML(
        'beforebegin',
        `<button class="g" data-sva="srch" aria-label="${esc(tr('Search'))}">${ico('search')}</button>`
      );
  }
}
$('svd').addEventListener(
  'click',
  e => {
    if (e.target.closest('[data-sva="srch"]')) {
      e.stopPropagation();
      SV.pane === 'sr' ? ((SV.pane = ''), svDraw()) : svSearchPane();
    }
  },
  true
);

/* #эмодзи сервера: :имя: в сообщении становится картинкой */
const svEmo = s => (svD(s) || {}).emo || {};
function svEmoFill(box) {
  const E = svEmo();
  if (!Object.keys(E).length) return;
  box.querySelectorAll('.svtx').forEach(t => {
    if (t._e) return;
    t._e = 1;
    t.innerHTML = t.innerHTML.replace(/:([a-z0-9_]{2,24}):/g, (m, n) =>
      E[n] && /^data:image\/(png|webp|gif);base64,/.test(E[n])
        ? `<img class="svemo" src="${E[n]}" alt=":${n}:" title=":${n}:">`
        : m
    );
  });
}
$('svstk').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="svemo" aria-label="${esc(tr('Emoji'))}">${ico('spark')}</button>`
);
$('svemo').onclick = () => {
  const E = svEmo(),
    U = ['😀', '😂', '🥲', '😍', '😎', '🤔', '😭', '😡', '👍', '👎', '🙏', '🔥', '💯', '🎉', '❤️', '💀', '👀', '✨', '🎵', '🎧'],
    p = document.createElement('div');
  p.id = 'svemp';
  p.innerHTML = `${
    Object.keys(E).length
      ? `<small>${esc(svD().n)}</small><div>${Object.entries(E)
          .map(([n, u]) => `<button data-emo=":${esc(n)}:" title=":${esc(n)}:"><img src="${u}" alt=":${esc(n)}:"></button>`)
          .join('')}</div>`
      : ''
  }<small>${esc(tr('Emoji'))}</small><div>${U.map(x => `<button data-emo="${x}">${x}</button>`).join('')}</div>`;
  document.querySelectorAll('#svemp').forEach(x => x.remove());
  $('svm').appendChild(p);
  p.onclick = e => {
    const b = e.target.closest('[data-emo]');
    if (!b) return;
    const t = $('svt'),
      i = t.selectionStart || t.value.length;
    t.value = t.value.slice(0, i) + b.dataset.emo + t.value.slice(i);
    p.remove();
    t.focus();
  };
  setTimeout(
    () =>
      document.addEventListener(
        'pointerdown',
        function f(e) {
          if (!p.contains(e.target)) {
            p.remove();
            document.removeEventListener('pointerdown', f, true);
          }
        },
        true
      ),
    0
  );
};
/* эмодзи сервера */
function svSetEmoji() {
  const B = $('svsb'),
    E = svEmo();
  if (!B || $('sseh')) return;
  const r = B.querySelector('[data-ss="ra"]');
  if (!r) return;
  r.insertAdjacentHTML(
    'afterend',
    `<h4 id="sseh">${esc(trf('Emoji: {n} of {m}', { n: Object.keys(E).length, m: 50 }))}</h4><div class="sseg">${Object.entries(E)
      .map(
        ([n, u]) =>
          `<span><img src="${u}" alt=""><small>:${esc(n)}:</small><button class="g" data-sed="${esc(n)}" aria-label="${esc(tr('Delete'))}">${ico('x')}</button></span>`
      )
      .join(
        ''
      )}</div><button class="tg" data-ss="ea">${ico('plus')} ${esc(tr('Add an emoji'))}</button><input type="file" id="ssef" accept="image/png,image/gif,image/webp,image/jpeg" hidden>`
  );
}
$('svsb').addEventListener(
  'click',
  e => {
    const a = e.target.closest('[data-ss="ea"]'),
      d = e.target.closest('[data-sed]');
    if (a) {
      e.stopPropagation();
      if (Object.keys(svEmo()).length >= 50) {
        toast(tr('Up to 50 emoji'));
        return;
      }
      $('ssef').click();
    } else if (d) {
      e.stopPropagation();
      const emo = { ...svEmo() };
      delete emo[d.dataset.sed];
      svUpd({ emo });
    }
  },
  true
);
$('svsb').addEventListener(
  'change',
  async e => {
    if (e.target.id !== 'ssef') return;
    e.stopPropagation();
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const u = await svEmoPic(f);
    if (!u) {
      toast(tr('This picture can’t be used'));
      return;
    }
    svAsk(
      'Emoji name',
      '',
      tr('Latin letters, digits and _'),
      n => {
        n = n
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 24);
        if (n.length < 2) {
          toast(tr('Latin letters, digits and _'));
          return;
        }
        svUpd({ emo: { ...svEmo(), [n]: u } });
      },
      24
    );
  },
  true
);
function svEmoPic(f) {
  return new Promise(res => {
    const u = URL.createObjectURL(f),
      im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(u);
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const k = Math.min(64 / im.width, 64 / im.height),
        w = im.width * k,
        h = im.height * k;
      c.getContext('2d').drawImage(im, (64 - w) / 2, (64 - h) / 2, w, h);
      let d = c.toDataURL('image/webp', 0.85);
      if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/png');
      res(d.length <= 14000 ? d : null);
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      res(null);
    };
    im.src = u;
  });
}
