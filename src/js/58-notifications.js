/* ─── Вебхуки, уведомления, каталог серверов ─── */
/* #вебхуки: переименовать, перенести в другой канал, новая ссылка */
/* кнопка «Изменить» */
function svHkEdit() {
  const B = $('sshk');
  if (B)
    B.querySelectorAll('[data-hkx]').forEach(x => {
      if (!x.previousElementSibling || !x.previousElementSibling.dataset.hke)
        x.insertAdjacentHTML(
          'beforebegin',
          `<button class="g" data-hke="${esc(x.dataset.hkx)}" aria-label="${esc(tr('Edit'))}" title="${esc(tr('Edit'))}">${ico('edit')}</button>`
        );
    });
}
function svHkEd(id) {
  const s = SV.sid,
    h = (SV.hk[s] || []).find(x => x.id === id),
    chs = svChs(s, 't');
  if (!h) return;
  $('svq').querySelector('h2').textContent = h.n;
  $('svqb').innerHTML =
    `<label class="fld"><span>${esc(tr('Name'))}</span><input id="hkn" class="num txt" maxlength="40" value="${esc(h.n)}"></label><label class="fld"><span>${esc(tr('Channel'))}</span><select id="hkc" class="num txt">${chs.map(([c, x]) => `<option value="${esc(c)}"${c === h.c ? ' selected' : ''}>#${esc(x.n)}</option>`).join('')}</select></label><button class="tg" id="hknew">${ico('redo')} ${esc(tr('New link'))}</button><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="hkok">${esc(tr('Save'))}</button></div>`;
  showAnim($('svq'));
  const put = async (tk, c, n) => {
    /* правила не дают менять вебхук на месте: удаляем и создаём заново, а при неудаче возвращаем прежний */
    const R = svRef(s).collection('hk').doc(id),
      o = { by: SV.uid, at: h.at || Date.now() };
    await R.delete();
    try {
      await R.set({ c, n, tk, ...o });
    } catch (e) {
      await R.set({ c: h.c, n: h.n, tk: h.tk, ...o }).catch(() => {});
      throw e;
    }
    svLog('hked', '', n);
  };
  $('hkok').onclick = async () => {
    const n = $('hkn').value.trim().slice(0, 40),
      c = $('hkc').value;
    if (!n || !c) return;
    if (n === h.n && c === h.c) {
      vxHide('svq');
      return;
    }
    $('hkok').disabled = true;
    try {
      await put(h.tk, c, n);
      vxHide('svq');
      svHkLoad();
    } catch (e) {
      svErr(e);
      $('hkok').disabled = false;
    }
  };
  $('hknew').onclick = () =>
    ask(
      'The old link stops working. Make a new one?',
      async () => {
        const n = $('hkn').value.trim().slice(0, 40) || h.n,
          c = $('hkc').value || h.c,
          tok = svId(32);
        try {
          await put(await svSha(tok), c, n);
          svHkShow(s, id, tok, n);
          svHkLoad();
        } catch (e) {
          svErr(e);
        }
      },
      'New link',
      true
    );
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('[data-hke]');
    if (!b) return;
    e.stopPropagation();
    svHkEd(b.dataset.hke);
  },
  true
);

/* #уведомления каждого сервера и канала: все сообщения, только @упоминания, без звука; счётчики непрочитанного */
const svNtfK = k => {
  const v = svMuL()[k];
  return v === 1 || v === '1' ? 'm' : v === 'a' || v === 'm' || v === 'x' ? v : '';
};
const svNtf = (s, c) => svNtfK(s + '/' + c) || svNtfK(s + '/*') || 'a';
function svNtfItems(k) {
  const sv = /\/\*$/.test(k),
    cur = svNtfK(k) || (sv ? 'a' : svNtfK(k.split('/')[0] + '/*') || 'a');
  return [
    { sep: 1 },
    ...[
      ['a', 'All messages', 'chat'],
      ['m', 'Only @mentions', 'user'],
      ['x', 'Mute notifications', 'belloff']
    ].map(([v, l, i]) => ({ ic: i, l: tr(l) + (cur === v ? ' ✓' : ''), f: () => svNtfSet(k, v) }))
  ];
}
/* Уровень уведомлений сервера или канала. Все шаги по порядку */
function svNtfSet(k, v) {
  svNtfSetMain(k, v);
  /* сообщить воркеру для push */
  ntfSync();
}
/* основа: уровень уведомлений сервера или канала */
function svNtfSetMain(k, v) {
  const o = svMuL(),
    sv = /\/\*$/.test(k),
    base = sv ? 'a' : svNtfK(k.split('/')[0] + '/*') || 'a';
  if (v === base) delete o[k];
  else o[k] = v;
  libW('voxelify-svmu:' + SV.uid, o);
  toast(tr(v === 'x' ? 'Muted' : v === 'm' ? 'Only @mentions' : 'Notifications are on'));
  svDraw();
}
const UNC = {};
let uncQ = 0;
async function uncGet(s, c, seen, at) {
  const k = s + '/' + c;
  if (UNC[k] && UNC[k].busy) return;
  UNC[k] = { ...(UNC[k] || {}), busy: 1 };
  uncQ++;
  try {
    const q = await svRef(s).collection('c').doc(c).collection('m').where('at', '>', seen).limit(51).get();
    UNC[k] = { n: q.docs.filter(d => d.data().from !== SV.uid).length, seen, at };
  } catch (e) {
    UNC[k] = { n: 0, seen, at, err: 1 };
  } finally {
    uncQ--;
  }
  if (!$('svd').hidden) svDraw();
}
/* сколько непрочитанного в канале. 0 — нет или ещё считаем: тогда число появится со следующим рисованием */
function uncN(s, c) {
  const x = (SV.st[s] || {})[c];
  if (!x || svNtf(s, c) !== 'a' || !svUnread(s, c)) return 0;
  const q = UNC[s + '/' + c],
    seen = svSeen(s, c);
  if (q && !q.busy && q.seen === seen) {
    if (+x.at > q.at) {
      q.n += x.from !== SV.uid ? 1 : 0;
      q.at = +x.at;
    }
    return q.n;
  }
  if ((!q || !q.busy) && uncQ < 3) uncGet(s, c, seen, +x.at);
  return 0;
}
/* число на значке сервера или группы. Смотрим не больше четырёх каналов, чтобы не тратить лишние чтения базы */
function uncSv(s) {
  const n = svChs(s, 't')
    .filter(([c]) => svUnread(s, c) && !(s === SV.sid && c === SV.cid))
    .slice(0, 4)
    .reduce((a, [c]) => a + uncN(s, c), 0);
  return n > 50 ? '50+' : n ? String(n) : '';
}
/* каналы без уведомлений сразу прочитаны */
function svDrawSeen() {
  try {
    for (const s of SV.my || [])
      for (const c in SV.st[s] || {}) {
        const x = SV.st[s][c];
        if (svNtf(s, c) === 'x' && +x.at > svSeen(s, c)) svSeen(s, c, +x.at);
      }
  } catch (e) {}
}
/* счётчики непрочитанного */
function svDrawUnread() {
  const C = $('svc'),
    s = SV.sid;
  if (!C || !s || $('svd').hidden) return;
  C.querySelectorAll('[data-svch]').forEach(b => {
    const c = b.dataset.svch,
      lv = svNtf(s, c);
    b.classList.toggle('mu', lv !== 'a');
    b.classList.toggle('mux', lv === 'x');
    let e = b.querySelector('.svunc');
    const u = c === SV.cid ? 0 : svUnread(s, c),
      n = u ? uncN(s, c) : 0;
    if (n > 0) {
      const t = n > 50 ? '50+' : String(n);
      if (!e) {
        b.insertAdjacentHTML('beforeend', '<b class="svunc"></b>');
        e = b.querySelector('.svunc');
      }
      if (e.textContent !== t) e.textContent = t;
      e.classList.toggle('men', u === 2);
    } else if (e) e.remove();
  });
}

/* #push-уведомления следуют уровню сервера и канала: уровни копируются в push/{я}, воркер читает их перед отправкой */
const ntfMap = () => {
  const o = svMuL(),
    m = {};
  for (const k in o) {
    const v = o[k] === 1 || o[k] === '1' ? 'm' : o[k];
    if (v === 'a' || v === 'm' || v === 'x') m[k] = v;
  }
  return m;
};
let ntfLast = '';
function ntfSync() {
  const u = SV.uid || myUid();
  if (!u || !FB || !fbOn()) return;
  const m = ntfMap(),
    j = JSON.stringify(m);
  if (j === ntfLast) return;
  ntfLast = j;
  FB.db
    .collection('push')
    .doc(u)
    .set({ mu: m }, { mergeFields: ['mu'] })
    .catch(() => {
      ntfLast = '';
    });
}
setInterval(ntfSync, 60000);
setTimeout(ntfSync, 12000);

/* #публичный каталог бесплатный: владелец публикует сервер с описанием и метками */
function svPubBox(d) {
  if (d.pub)
    return `<div class="sspubst"><b>${esc(tr('Public server'))}</b><small>${esc(tr('Shown in the catalog'))}</small><div class="rb wrap"><button class="tg" id="sspubed">${esc(tr('Description and tags'))}</button><button class="tg" id="sspubx">${esc(tr('Hide from the catalog'))}</button></div></div>`;
  return `<button class="adcr" id="sspubgo"><span><b>${esc(tr('Publish the server'))}</b><small>${esc(tr('Show it in the public catalog'))}</small></span>${ico('next')}</button>`;
}
/* каталог бесплатный: без цен и планов */
function svPubFree() {
  const B = $('svpubdb');
  if (!B || SVPUB.edit) return;
  B.querySelectorAll('.sppay,.spplans,.sphint,.set-actions').forEach(x => x.remove());
  B.insertAdjacentHTML('beforeend', `<div class="set-actions"><button id="sppub">${esc(tr('Publish'))}</button></div>`);
}
$('svpubdb').addEventListener(
  'click',
  async e => {
    const b = e.target.closest('#sppub');
    if (!b) return;
    e.stopPropagation();
    svPubTag();
    const ds = await svPubSave();
    if (!ds) {
      toast(tr('Write a few words “About the server” first'));
      return;
    }
    b.disabled = true;
    try {
      await svRef(SV.sid).update({ pub: true });
      svD().pub = true;
      svLog('settings', '', 'pub');
      vxHide('svpubd');
      toast(tr('The server is in the public catalog now'));
      if (!$('svs').hidden) svSetDraw();
    } catch (x) {
      svErr(x);
    } finally {
      b.disabled = false;
    }
  },
  true
);

/* #треки из интернета, которые вы слушаете, идут в «Недавно слушали», а не в библиотеку. Понравившийся (♥) остаётся в «Избранном», но не в списке «Все» */
let RREC = [];
try {
  RREC = (JSON.parse(localStorage.getItem('voxelify-rrec') || '[]') || []).filter(x => x && x.auid && x.stream).slice(0, 24);
} catch (e) {
  RREC = [];
}
const rrecSave = () => {
  try {
    localStorage.setItem('voxelify-rrec', JSON.stringify(RREC));
  } catch (e) {}
};
let rrecTok = -1;
setInterval(() => {
  if (cfg.track !== 'all') return;
  const t = queue[idx];
  if (!t || !t.auid || !t.stream || t.radio || tracks.some(x => x.id === t.id) || a.paused || rrecTok === tok) return;
  if (a.currentTime < Math.min(30, (isFinite(a.duration) && a.duration > 0 ? a.duration : 60) * 0.5)) return;
  rrecTok = tok;
  RREC = [
    {
      id: t.id,
      auid: t.auid,
      name: String(t.name || '').slice(0, 200),
      artist: String(t.artist || '').slice(0, 120),
      dur: +t.dur || 0,
      cover: /^https:\/\//.test(t.cover || '') ? t.cover : '',
      art: /^https:\/\//.test(t.art || '') ? t.art : '',
      stream: t.stream,
      license: t.license || '',
      l: Date.now()
    },
    ...RREC.filter(x => x.auid !== t.auid)
  ].slice(0, 24);
  rrecSave();
}, 2000);
let RRQ = [];
homeShelves = (f =>
  function () {
    let h = f.apply(this, arguments) || '';
    const lib = tracks.filter(t => lh[t.id]).map(t => ({ t, l: lh[t.id].l })),
      on = RREC.filter(x => !tracks.some(t => t.auid === x.auid)).map(x => ({ t: x, l: x.l }));
    if (!on.length) return h;
    RRQ = [...lib, ...on]
      .sort((x, y) => y.l - x.l)
      .slice(0, 12)
      .map(x => x.t);
    const sec = `<h3 class="shh">${esc(tr('Recently played'))}</h3><div class="cards">${RRQ.map((t, i) => `<button class="card" data-rrq="${i}">${cover(t, 132)}<b>${esc(t.name)}</b><small>${esc(t.artist || (t.dur ? fmt(t.dur) : ''))}</small></button>`).join('')}</div>`;
    const head = `<h3 class="shh">${esc(tr('Recently played'))}</h3>`,
      i = h.indexOf(head);
    if (i >= 0) {
      const j = h.indexOf('</div>', h.indexOf('<div class="cards">', i));
      h = h.slice(0, i) + sec + h.slice(j + 6);
    } else h = h ? h.replace('<div class="hshelves">', '<div class="hshelves">' + sec) : `<div class="hshelves">${sec}</div>`;
    return h;
  })(homeShelves);
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('[data-rrq]');
    if (!b) return;
    e.stopPropagation();
    const i = +b.dataset.rrq;
    if (!RRQ[i]) return;
    queue = RRQ.slice();
    uq = [];
    play(i);
  },
  true
);
saveRemote = (f =>
  async function (t, fav) {
    const id = await f.apply(this, arguments);
    try {
      if (id != null && t && t.auid) {
        const m = await getMetaById(id);
        if (m) {
          const was = !!m.lk;
          if (fav && !was && !tracks.some(x => x.id === id && x.added < Date.now() - 5000)) {
            m.lk = 1;
          } else if (!fav && was) delete m.lk;
          if (!!m.lk !== was) {
            await saveMeta(m);
            const x = tracks.find(q => q.id === id);
            if (x) {
              if (m.lk) x.lk = 1;
              else delete x.lk;
            }
            draw();
          }
        }
      }
    } catch (e) {}
    return id;
  })(saveRemote);
/* один раз: треки из интернета, которые только лайкнули, уходят из «Все» */
(async () => {
  try {
    if (localStorage.getItem('voxelify-lkmig')) return;
    for (let n = 0; n < 40 && !window.__libReady && !tracks.length; n++) await new Promise(r => setTimeout(r, 250));
    for (const t of tracks)
      if (t.auid && t.ls && !t.keep && favs.has(t.id) && !t.lk) {
        const m = await getMetaById(t.id);
        if (m) {
          m.lk = 1;
          await saveMeta(m);
          t.lk = 1;
        }
      }
    localStorage.setItem('voxelify-lkmig', '1');
    draw();
  } catch (e) {}
})();

/* #песня профиля переживает новый вход: возвращается из облака, пустая никогда не затирает её */
(async () => {
  for (let n = 0; n < 60; n++) {
    const a = accCur();
    if (a && a.google && FB && window.__accReady) break;
    await new Promise(r => setTimeout(r, 1000));
  }
  const a = accCur();
  if (!a || !a.google || !FB || 'song' in prof) return;
  try {
    const d = (await FB.db.collection('users').doc(a.google.uid).get()).data() || {};
    let ch = 0;
    if (psSong(d)) {
      prof.song = d.song;
      ch = 1;
    }
    if (Array.isArray(d.shw) && d.shw.length && !('shw' in prof)) {
      prof.shw = d.shw;
      ch = 1;
    }
    if (ch) {
      profSave();
      if (!$('prof').hidden) profDraw();
    }
  } catch (e) {}
})();
