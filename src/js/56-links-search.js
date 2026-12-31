/* ─── Карточки ссылок, поиск по истории, группы, ветки ─── */
/* #карточки ссылок в личных чатах и каналах. У первой ссылки сообщения маленькая карточка: профили, треки, приглашения и альбомы Voxelify — из наших данных; YouTube, SoundCloud и Audius отвечают браузеру сами; остальные идут через воркер, он читает только заголовок, описание и картинку. Грузятся, когда видны, до 3 сразу, помнятся 3 дня. Без карточки: ссылка в угловых скобках, в спойлере или в коде; автор может скрыть карточку, тогда ссылка встаёт в скобки */
const LP = { c: new Map(), q: [], run: 0, off: 0, bad: 0, io: null, st: 0 };
try {
  const o = JSON.parse(localStorage.getItem('vxlp') || '{}'),
    n = Date.now();
  for (const k in o) if (o[k] && n - o[k].at < 2592e5) LP.c.set(k, o[k]);
} catch (e) {}
function lpSave() {
  clearTimeout(LP.st);
  LP.st = setTimeout(() => {
    try {
      localStorage.setItem(
        'vxlp',
        JSON.stringify(Object.fromEntries([...LP.c.entries()].filter(([k, v]) => v && v.at).slice(-250)))
      );
    } catch (e) {}
  }, 800);
}
function lpUrl(t) {
  t = String(t || '')
    .replace(/```[\s\S]*?```|`[^`\n]*`/g, ' ')
    .replace(SPLRX, ' ')
    .replace(/<https?:\/\/[^\s>]*>/g, ' ');
  const m = t.match(/https?:\/\/[^\s<>"'`]+/);
  if (!m) return null;
  let raw = m[0];
  while (/[).,!?;:»\]'"]$/.test(raw) && !(raw.endsWith(')') && raw.split('(').length > raw.split(')').length - 1))
    raw = raw.slice(0, -1);
  if (raw.length > 500) return null;
  try {
    const u = new URL(raw);
    if (!/^https?:$/.test(u.protocol) || (!u.hostname.includes('.') && u.hostname !== 'localhost')) return null;
    return { raw, u: u.href };
  } catch (e) {
    return null;
  }
}
/* что это за ссылка: профиль, трек, YouTube или обычная */
function lpKind(href) {
  const x = new URL(href),
    h = x.hostname.replace(/^(www|m|music)\./, '');
  const own =
    (x.origin === location.origin && x.pathname === location.pathname) ||
    (x.hostname === 'wisper-2010.github.io' && /^\/Voxelify\/?(index\.html)?$/.test(x.pathname));
  if (own) {
    let m = x.hash.match(/^#(u|t)=([A-Za-z0-9_.%-]{1,64})$/);
    if (m) return { k: m[1] === 'u' ? 'vu' : 'vt', v: decodeURIComponent(m[2]), h: x.hash };
    m = x.hash.match(/^#sv=([a-z0-9]{10})$/);
    if (m) return { k: 'vs', v: m[1], h: x.hash };
    m = x.hash.match(/^#join=([A-Za-z0-9]{4,8})$/);
    if (m) return { k: 'vj', v: m[1], h: x.hash };
    m = x.hash.match(/^#alb=([\w-]+)/);
    if (m) return { k: 'va', v: m[1], h: x.hash };
    return { k: 'vx', h: x.hash };
  }
  if (h === 'youtube.com' || h === 'youtu.be') {
    const id =
      h === 'youtu.be'
        ? x.pathname.slice(1, 12)
        : x.searchParams.get('v') || (x.pathname.match(/^\/(shorts|live|embed)\/([\w-]{11})/) || [])[2];
    if (id && /^[\w-]{11}$/.test(id)) return { k: 'yt', v: id };
  }
  if (h === 'soundcloud.com' || h === 'on.soundcloud.com') return { k: 'sc' };
  if (h === 'audius.co') return { k: 'au' };
  return { k: 'gen' };
}
const lpNet = async (u, o = {}) => {
  const a = new AbortController(),
    t = setTimeout(() => a.abort(), 6000);
  try {
    const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: a.signal, ...o });
    if (!r.ok) throw Object.assign(new Error('http'), { st: r.status });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
};
const lpImg = v =>
  typeof v === 'string' && (/^https:\/\/[^\s"'<>]{4,600}$/.test(v) || /^data:image\/(jpeg|png|webp|gif);base64,/.test(v))
    ? v
    : '';
/* загрузить данные для карточки ссылки */
async function lpLoad(href) {
  const K = lpKind(href),
    x = new URL(href),
    host = x.hostname.replace(/^www\./, ''),
    C = (s, n) =>
      String(s || '')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, n);
  if (K.k[0] === 'v') {
    const o = { s: 'Voxelify', ic: 'spark', t: '', d: '', i: '' };
    if (K.k === 'va') {
      try {
        const d = JSON.parse(ub64u(K.v));
        o.t = C(d.n, 120);
        o.d = C([d.a, trf('Tracks: {n}', { n: (d.t || []).length })].filter(Boolean).join(' · '), 160);
        o.ic = 'disc';
      } catch (e) {}
      return o;
    }
    if (K.k === 'vj') {
      o.t = tr('Listen together');
      o.d = tr('Join');
      o.ic = 'users';
      return o;
    }
    if (K.k === 'vx' || !fbOn()) return o;
    const fb = await fbInit();
    if (!fb) return o;
    if (K.k === 'vu') {
      const h = await fb.db.collection('handles').doc(K.v.toLowerCase()).get();
      if (!h.exists) return o;
      const d = (await userGet(h.data().uid)) || {};
      o.t = C(d.name || d.handle || K.v, 120);
      o.d = C('@' + (d.handle || K.v) + (d.bio ? ' · ' + d.bio : ''), 160);
      o.i = lpImg(d.av);
      o.ic = 'user';
      o.sq = 1;
    } else if (K.k === 'vt') {
      const d = await fb.db.collection('tracks').doc(K.v).get();
      if (!d.exists) return o;
      const t = d.data();
      o.t = C(t.title, 120);
      o.d = C(t.artist || '@' + (t.handle || ''), 160);
      o.i = lpImg(t.cover);
      o.ic = 'note';
      o.sq = 1;
    } else if (K.k === 'vs') {
      const d = await fb.db.collection('svinv').doc(K.v).get();
      if (!d.exists) return o;
      o.t = C(d.data().n, 120);
      o.d = tr('Server invite');
      o.ic = 'users';
    }
    return o;
  }
  if (K.k === 'yt') {
    const o = { s: 'YouTube', ic: 'play', t: 'YouTube', d: '', i: `https://i.ytimg.com/vi/${K.v}/hqdefault.jpg`, w: 1 };
    try {
      const j = await lpNet('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(href));
      o.t = C(j.title, 140) || o.t;
      o.d = C(j.author_name, 100);
    } catch (e) {}
    return o;
  }
  if (K.k === 'sc') {
    const j = await lpNet('https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(href));
    return {
      s: 'SoundCloud',
      ic: 'note',
      t: C(j.title, 140),
      d: C(j.author_name || j.description, 160),
      i: lpImg(j.thumbnail_url),
      sq: 1
    };
  }
  if (K.k === 'au') {
    const j = await lpNet(AU + '/resolve?app_name=voxelify&url=' + encodeURIComponent(href)),
      d = (j && j.data) || {},
      A = d.artwork || d.profile_picture || {};
    return {
      s: 'Audius',
      ic: 'note',
      t: C(d.title || d.playlist_name || d.name, 140),
      d: C(d.user ? d.user.name : d.handle ? '@' + d.handle : '', 120),
      i: lpImg(A['480x480'] || A['150x150']),
      sq: 1
    };
  }
  const o = { s: host, ic: 'globe', t: '', d: '', i: '' };
  const W = window.VX_AUTH && VX_AUTH.worker,
    cu = FB && FB.auth && FB.auth.currentUser;
  if (Date.now() > LP.off && W && cu) {
    try {
      const j = await lpNet(W + '/lp?u=' + encodeURIComponent(href), {
        headers: { authorization: 'Bearer ' + (await cu.getIdToken()) }
      });
      o.t = C(j.t, 140);
      o.d = C(j.d, 200);
      o.i = lpImg(j.i);
      o.s = C(j.s, 60) || host;
      LP.bad = 0;
    } catch (e) {
      /* 400 — эту ссылку воркер не открывает, остальные ни при чём. Три других сбоя подряд — перерыв на 5 минут */
      if (!(e && e.st === 400) && ++LP.bad >= 3) {
        LP.bad = 0;
        LP.off = Date.now() + 3e5;
      }
    }
  }
  return o;
}
function lpGet(href) {
  const c = LP.c.get(href);
  if (c && (c.d || Date.now() - c.at < 6e5)) return Promise.resolve(c.d);
  if (c && c.p) return c.p;
  const p = new Promise(ok => {
    LP.q.push(async () => {
      let d = null;
      try {
        d = await lpLoad(href);
      } catch (e) {}
      LP.c.set(href, { at: Date.now(), d });
      lpSave();
      ok(d);
    });
    lpPump();
  });
  LP.c.set(href, { p });
  return p;
}
function lpPump() {
  while (LP.run < 3 && LP.q.length) {
    const f = LP.q.shift();
    LP.run++;
    f().finally(() => {
      LP.run--;
      lpPump();
    });
  }
}
function lpInner(href, d) {
  const K = lpKind(href),
    x = new URL(href),
    host = x.hostname.replace(/^www\./, '');
  d = d || { s: host, ic: 'globe' };
  const t = d.t || (K.k === 'gen' ? host + (x.pathname.length > 1 ? decodeURI(x.pathname).slice(0, 60) : '') : 'Voxelify'),
    pic = d.i
      ? `<img class="vxlpi${d.w ? ' w' : ''}" src="${esc(d.i)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-ic="${esc(d.ic || 'globe')}">`
      : `<span class="vxlpg">${ico(d.ic || 'globe')}</span>`;
  return `${pic}<span class="vxlpb"><i class="vxlps">${ico(d.ic || 'globe')}${esc(d.s || host)}</i><b>${esc(t)}</b>${d.d ? `<span>${esc(d.d)}</span>` : ''}</span>`;
}
function lpCard(L, mine) {
  const K = lpKind(L.u),
    own = K.k[0] === 'v',
    c = LP.c.get(L.u),
    ready = c && 'd' in c && !c.p;
  return `<div class="vxlp${ready ? '' : ' ld'}" data-lpu="${esc(L.u)}" data-lpraw="${esc(L.raw)}"><a class="vxlpa" href="${esc(L.u)}"${own ? ' data-lpin="' + esc(K.h || '') + '"' : ' target="_blank" rel="noopener noreferrer nofollow"'}>${ready ? lpInner(L.u, c.d) : '<span class="vxlpg">' + ico('globe') + '</span><span class="vxlpb"><b></b><span></span></span>'}</a>${mine ? `<button class="vxlpx" type="button" title="${esc(tr('Hide preview'))}" aria-label="${esc(tr('Hide preview'))}">${ico('x')}</button>` : ''}</div>`;
}
/* карточка загружается, только когда её видно */
function lpWatch(el) {
  if (!el.classList.contains('ld')) return;
  if (!LP.io)
    LP.io = new IntersectionObserver(
      es => {
        for (const e of es) {
          if (!e.isIntersecting) continue;
          LP.io.unobserve(e.target);
          const n = e.target,
            u = n.dataset.lpu;
          lpGet(u).then(d => {
            for (const c of document.querySelectorAll(`.vxlp.ld[data-lpu="${CSS.escape(u)}"]`)) {
              const a = c.querySelector('.vxlpa');
              if (a) a.innerHTML = lpInner(u, d);
              c.classList.remove('ld');
            }
          });
        }
      },
      { rootMargin: '200px' }
    );
  LP.io.observe(el);
}
/* ссылка в личном сообщении нажимается; угловые скобки вокруг неё пропадают */
function dmFmt(t) {
  return splTags(
    splMark(esc(t))
      .replace(/&lt;(https?:\/\/[^\s<]+?)&gt;/g, '$1')
      .replace(/https?:\/\/[^\s<\u0001\u0002]+/g, u => {
        let tail = '';
        while (/[).,!?;:»\]]$/.test(u) && !(u.endsWith(')') && u.split('(').length > u.split(')').length - 1)) {
          tail = u.slice(-1) + tail;
          u = u.slice(0, -1);
        }
        return `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u}</a>${tail}`;
      })
  );
}
/* ссылки и их карточки */
function msgsLinks() {
  const box = $('chm');
  if (!box) return;
  const me = myUid();
  let grew = false;
  for (const m of SOC.msgs || []) {
    if (typeof m.text !== 'string' || !m.text) continue;
    const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    const tx = el.querySelector(':scope>.chtx');
    if (!tx) continue;
    if (/https?:\/\//.test(m.text) && el._fmt !== m.text) {
      el._fmt = el._spl = m.text;
      tx.innerHTML = dmFmt(m.text);
    }
    const L = lpUrl(m.text),
      cur = el.querySelector(':scope>.vxlp');
    if (cur && (!L || cur.dataset.lpu !== L.u)) {
      cur.remove();
    }
    if (L && !el.querySelector(':scope>.vxlp')) {
      tx.insertAdjacentHTML('afterend', lpCard(L, m.from === me));
      lpWatch(el.querySelector(':scope>.vxlp'));
      grew = true;
    }
  }
  splKeep(box);
  if (grew && box._stick) box.scrollTop = box.scrollHeight;
}
/* карточки ссылок */
function svMsgsLinks() {
  const B = $('svl');
  if (!B) return;
  const end = B.scrollHeight - B.scrollTop - B.clientHeight < 4;
  let grew = false;
  for (const m of SV.msgs || []) {
    if (typeof m.text !== 'string' || !m.text) continue;
    const L = lpUrl(m.text);
    if (!L) continue;
    const el = B.querySelector(`.svmg[data-m="${CSS.escape(m.id)}"]`),
      tx = el && el.querySelector('.svtx');
    if (!tx || (tx.nextElementSibling && tx.nextElementSibling.classList.contains('vxlp'))) continue;
    tx.insertAdjacentHTML('afterend', lpCard(L, m.from === SV.uid));
    lpWatch(tx.nextElementSibling);
    grew = true;
  }
  if (grew && end) B.scrollTop = B.scrollHeight;
}
document.addEventListener(
  'error',
  e => {
    const i = e.target;
    if (i && i.classList && i.classList.contains('vxlpi'))
      i.outerHTML = '<span class="vxlpg">' + ico(i.dataset.ic || 'globe') + '</span>';
  },
  true
);
document.addEventListener(
  'click',
  async e => {
    const x = e.target.closest && e.target.closest('.vxlpx');
    if (x) {
      e.preventDefault();
      e.stopPropagation();
      const c = x.closest('.vxlp'),
        raw = c.dataset.lpraw,
        dm = c.closest('.chm'),
        sv = c.closest('.svmg');
      try {
        if (dm) {
          const m = (SOC.msgs || []).find(y => y.id === dm.dataset.mid);
          if (!m || m.from !== myUid() || !SOC.open) return;
          const t = m.text.replace(raw, '<' + raw + '>');
          if (t === m.text || t.length > 1000) return;
          c.remove();
          await FB.db
            .collection('chats')
            .doc(SOC.open)
            .collection('m')
            .doc(m.id)
            .update({ text: t, ed: +m.ed > 0 ? +m.ed : 0 });
        } else if (sv) {
          const m = (SV.msgs || []).find(y => y.id === sv.dataset.m);
          if (!m || m.from !== SV.uid) return;
          const t = m.text.replace(raw, '<' + raw + '>');
          if (t === m.text || t.length > 2000) return;
          c.remove();
          await svMsgRef(m.id).update({ text: t });
        }
      } catch (err) {
        toast(tr('Not allowed.'));
      }
      return;
    }
    const a = e.target.closest && e.target.closest('.vxlpa[data-lpin]');
    if (a) {
      e.preventDefault();
      const h = a.dataset.lpin;
      if (!h) return;
      if (location.hash === h) history.replaceState(null, '', location.pathname + location.search);
      location.hash = h;
    }
  },
  true
);
/* #поиск по истории: личный чат или все текстовые каналы сервера. Слова, from:имя, in:канал (серверы), фильтры «Файлы», «Картинки», «Ссылки»; результат прокручивает чат к сообщению и подсвечивает его неоном. Сообщения читаются один раз и помнятся 3 минуты */
const SRCH = { c: {}, run: 0 };
const srMo = () => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth');
function vxHit(el) {
  el.classList.remove('vxhit');
  void el.offsetWidth;
  el.classList.add('vxhit');
  clearTimeout(el._hit);
  el._hit = setTimeout(() => el.classList.remove('vxhit'), 2700);
}
const srPre = k => [...new Set([k, tr(k)].map(x => x.toLowerCase()))];
/* разобрать запрос: слова, from:, in: */
function srParse(q) {
  const P = { w: [], from: '', inn: '' };
  q = String(q).toLowerCase();
  /* «от: имя» с пробелом — то же, что «от:имя» */
  for (const p of [...srPre('from:'), ...srPre('in:')])
    q = q
      .split(/(\s+)/)
      .map((x, i, a) => (x === p && a[i + 2] ? ((a[i + 1] = ''), x) : x))
      .join('');
  for (const t of q.split(/\s+/)) {
    if (!t) continue;
    const f = srPre('from:').find(p => t.startsWith(p));
    if (f) {
      P.from = t.slice(f.length).replace(/_/g, ' ');
      continue;
    }
    const i = srPre('in:').find(p => t.startsWith(p));
    if (i) {
      P.inn = t.slice(i.length).replace(/^#/, '').replace(/_/g, ' ');
      continue;
    }
    P.w.push(t);
  }
  return P;
}
const srHas = {
  file: m => !!(m.file || m.voice),
  img: m => !!((m.img && !m.stk) || m.gif || m.stk === 'gif'),
  link: m => /https?:\/\//.test(m.text || '')
};
function srPanel(k) {
  return `<div class="vxsr" data-k="${k}"><div class="vxsrb">${ico('search')}<input class="vxsrq" type="search" placeholder="${esc(tr('Search messages'))}" autocomplete="off" enterkeyhint="search" aria-label="${esc(tr('Search messages'))}">${k === 'dm' ? `<button class="g vxsrx" type="button" aria-label="${esc(tr('Close'))}">${ico('x')}</button>` : ''}</div>
 <div class="vxsrf"><button type="button" class="tk" data-tok="from:">${esc(tr('from:'))}</button>${k === 'sv' ? `<button type="button" class="tk" data-tok="in:">${esc(tr('in:'))}</button>` : ''}<i></i><button type="button" data-f="file">${ico('folder')}${esc(tr('Files'))}</button><button type="button" data-f="img">${ico('image')}${esc(tr('Pictures'))}</button><button type="button" data-f="link">${ico('ext')}${esc(tr('Links'))}</button></div>
 <div class="vxsrs" hidden></div><div class="vxsrl" role="list"></div></div>`;
}
function srNames(k, m) {
  if (k === 'sv') {
    const u = svU(m.from) || {};
    return [u.name, u.handle];
  }
  const me = m.from === myUid();
  return me ? [profName(), prof.handle, tr('You')] : [dmName(), ((USERC[m.from] || {}).d || {}).handle];
}
function srPeople(k) {
  if (k === 'sv')
    return Object.keys(SV.mem[SV.sid] || {})
      .map(u => {
        const x = svU(u) || {};
        return x.handle || x.name || '';
      })
      .filter(Boolean);
  return [prof.handle || profName(), dmName()].filter(Boolean);
}
function srChans() {
  return Object.entries((svD(SV.sid) || {}).ch || {})
    .filter(([c, x]) => x.t !== 'v' && svSee(c, SV.sid))
    .sort((a, b) => (a[1].o || 0) - (b[1].o || 0));
}
async function srGet(key, ref, n) {
  const c = SRCH.c[key];
  if (c && Date.now() - c.at < 18e4) return c.m;
  const q = await ref().orderBy('at', 'desc').limit(n).get();
  const m = q.docs.map(d => ({ id: d.id, ...d.data() }));
  SRCH.c[key] = { at: Date.now(), m };
  return m;
}
/* к прочитанному раньше добавить то, что сейчас на экране: новые сообщения и правки видны сразу, удалённые пропадают */
function srLive(m, live) {
  if (!live || !live.length) return m;
  const from = Math.min(...live.map(x => +x.at || 0));
  return [...live, ...m.filter(x => (+x.at || 0) < from)].sort((a, b) => (+b.at || 0) - (+a.at || 0));
}
function srSnip(m, P) {
  if (!m.text)
    return `<em>${esc(m.img && !m.stk ? tr('Photo') : m.gif || m.stk === 'gif' ? 'GIF' : m.voice ? tr('Voice message') : m.file ? m.file.n || tr('File') : m.stk ? tr('sticker') : '')}</em>`;
  let t = splMask(m.text).replace(/<(https?:\/\/[^\s>]+)>/g, '$1');
  const lo = t.toLowerCase();
  let at = -1;
  for (const w of P.w) {
    const i = lo.indexOf(w);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at > 50) {
    t = '…' + t.slice(at - 40);
  }
  t = t.slice(0, 220);
  let h = esc(t);
  for (const w of P.w.filter(w => w.length > 1).sort((a, b) => b.length - a.length)) {
    const e = esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    h = h.replace(new RegExp(e, 'gi'), x => '<mark>' + x + '</mark>');
  }
  return h;
}
/* искать по истории */
async function srRun(box) {
  const k = box.dataset.k,
    q = box.querySelector('.vxsrq').value,
    P = srParse(q),
    F = [...box.querySelectorAll('[data-f].on')].map(b => b.dataset.f),
    L = box.querySelector('.vxsrl'),
    run = ++SRCH.run;
  srSug(box);
  if (!P.w.length && !P.from && !P.inn && !F.length) {
    L.innerHTML = '';
    return;
  }
  if (!L.firstElementChild || !L.querySelector('.vxsrr')) L.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  let all = [];
  try {
    if (k === 'dm') {
      const id = SOC.open;
      if (!id) return;
      const m = await srGet('dm/' + id, () => FB.db.collection('chats').doc(id).collection('m'), 600);
      all = srLive(m, SOC.open === id ? SOC.msgs : null).map((x, i) => ({ ...x, _i: i }));
    } else {
      const s = SV.sid;
      let ch = srChans();
      if (P.inn)
        ch = ch.filter(([c, x]) =>
          String(x.n || '')
            .toLowerCase()
            .includes(P.inn)
        );
      ch = ch.slice(0, 15);
      for (let i = 0; i < ch.length; i += 3) {
        const part = await Promise.all(
          ch.slice(i, i + 3).map(([c, x]) =>
            srGet('sv/' + s + '/' + c, () => svRef(s).collection('c').doc(c).collection('m'), c === SV.cid ? 500 : 150)
              .then(m =>
                srLive(m, SV.sid === s && SV.cid === c ? SV.msgs : null).map((y, j) => ({ ...y, _c: c, _cn: x.n, _i: j }))
              )
              .catch(() => [])
          )
        );
        if (run !== SRCH.run) return;
        all = all.concat(...part);
      }
    }
  } catch (e) {
    if (run === SRCH.run) L.innerHTML = `<p class="hint chemp">${esc(tr('Not allowed.'))}</p>`;
    return;
  }
  if (run !== SRCH.run) return;
  const R = all
    .filter(m => {
      const t = (String(m.text || '') + ' ' + ((m.file && m.file.n) || '')).toLowerCase();
      if (P.w.some(w => !t.includes(w))) return false;
      if (P.from && !srNames(k, m).some(n => n && String(n).toLowerCase().includes(P.from))) return false;
      return F.every(f => srHas[f](m));
    })
    .sort((a, b) => (+b.at || 0) - (+a.at || 0))
    .slice(0, 80);
  L.innerHTML = R.length
    ? R.map(m => {
        const nm = srNames(k, m)[0] || '',
          w = new Date(+m.at || 0).toLocaleString(cfg.lang, {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
          });
        return `<button type="button" class="vxsrr" role="listitem" data-go="${esc(m.id)}" data-i="${m._i}"${m._c ? ` data-c="${esc(m._c)}"` : ''}><span class="vxsrh"><b>${esc(nm)}</b>${m._c ? `<i>#${esc(m._cn || '')}</i>` : ''}<small>${esc(w)}</small></span><span class="vxsrt">${srSnip(m, P)}</span></button>`;
      }).join('')
    : `<p class="hint chemp">${esc(tr('Nothing found'))}</p>`;
}
function srSug(box) {
  const k = box.dataset.k,
    i = box.querySelector('.vxsrq'),
    S = box.querySelector('.vxsrs'),
    last = (i.value.slice(0, i.selectionStart || i.value.length).match(/(\S*)$/) || ['', ''])[1].toLowerCase();
  const f = srPre('from:').find(p => last.startsWith(p)),
    c = k === 'sv' && srPre('in:').find(p => last.startsWith(p));
  let L = [];
  if (f) {
    const v = last.slice(f.length);
    L = [...new Set(srPeople(k))]
      .filter(n => n.toLowerCase().replace(/\s/g, '_').includes(v))
      .slice(0, 10)
      .map(n => [f, n]);
  } else if (c) {
    const v = last.slice(c.length).replace(/^#/, '');
    L = srChans()
      .map(([x, o]) => o.n || '')
      .filter(n => n && n.toLowerCase().replace(/\s/g, '_').includes(v))
      .slice(0, 10)
      .map(n => [c, n]);
  }
  S.hidden = !L.length;
  S.innerHTML = L.map(
    ([p, n]) => `<button type="button" data-sug="${esc(p + n.replace(/\s+/g, '_'))}">${p === c ? '#' : '@'}${esc(n)}</button>`
  ).join('');
}
/* события: один набор для обеих панелей */
let srT = 0;
document.addEventListener('input', e => {
  const i = e.target;
  if (!i.classList || !i.classList.contains('vxsrq')) return;
  const b = i.closest('.vxsr');
  srSug(b);
  clearTimeout(srT);
  srT = setTimeout(() => srRun(b), 260);
});
addEventListener(
  'keydown',
  e => {
    const i = e.target;
    if (!i.classList || !i.classList.contains('vxsrq')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(srT);
      srRun(i.closest('.vxsr'));
    } else if (e.key === 'Escape' && i.closest('#dmsr')) {
      e.preventDefault();
      e.stopPropagation();
      dmSrShow(false);
    }
  },
  true
);
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('.vxsr');
    if (!b) return;
    const k = b.dataset.k,
      i = b.querySelector('.vxsrq');
    let x;
    if ((x = e.target.closest('.vxsrx'))) {
      dmSrShow(false);
      return;
    }
    if ((x = e.target.closest('[data-tok]'))) {
      const v = i.value.replace(/\s+$/, '');
      i.value = (v ? v + ' ' : '') + tr(x.dataset.tok);
      i.focus();
      srSug(b);
      return;
    }
    if ((x = e.target.closest('[data-f]'))) {
      x.classList.toggle('on');
      x.setAttribute('aria-pressed', x.classList.contains('on'));
      srRun(b);
      return;
    }
    if ((x = e.target.closest('[data-sug]'))) {
      i.value = i.value.replace(/\S*$/, '') + x.dataset.sug + ' ';
      i.focus();
      b.querySelector('.vxsrs').hidden = true;
      srRun(b);
      return;
    }
    if ((x = e.target.closest('.vxsrr'))) {
      e.stopPropagation();
      const id = x.dataset.go,
        n = +x.dataset.i || 0;
      if (k === 'dm') {
        if (innerWidth <= 700) dmSrShow(false);
        dmJump(id, n);
      } else {
        const c = x.dataset.c;
        if (innerWidth <= 700) SV.pane = '';
        if (SV.cid !== c) svChan(c);
        SV.view = 'msg';
        SV.jump = id;
        if (SV.msgs.some(m => m.id === id)) {
          svDraw();
          svMsgs();
        } else {
          SV.lim = Math.min(520, Math.max(60, n + 30));
          svListen();
          svDraw();
        }
      }
    }
  },
  true
);
/* личный чат: кнопка поиска в шапке и панель над сообщениями */
$('chcall').insertAdjacentHTML(
  'beforebegin',
  `<button class="g" id="chsrch" hidden aria-label="${esc(tr('Search messages'))}" title="${esc(tr('Search messages'))}">${ico('search')}</button>`
);
$('chb2').insertAdjacentHTML('beforebegin', '<div id="dmsr" hidden></div>');
function dmSrShow(on) {
  const P = $('dmsr');
  if (!on) {
    P.hidden = true;
    $('chsrch').classList.remove('on');
    return;
  }
  if (P._id !== SOC.open || !P.firstElementChild) {
    P._id = SOC.open;
    P.innerHTML = srPanel('dm');
  }
  P.hidden = false;
  $('chsrch').classList.add('on');
  setTimeout(() => {
    const i = P.querySelector('.vxsrq');
    if (i) i.focus();
  }, 30);
}
$('chsrch').onclick = () => dmSrShow($('dmsr').hidden);
function dmJump(id, i) {
  const go = () => {
    const b = $('chm'),
      el = b && b.querySelector(`.chm[data-mid="${CSS.escape(id)}"]`);
    if (!el) return false;
    b._stick = false;
    el.scrollIntoView({ block: 'center', behavior: srMo() });
    vxHit(el);
    return true;
  };
  if (go()) return;
  if (SOC.open && FB) {
    SOC.lim = Math.min(1000, Math.max(SOC.lim || 80, (i || 0) + 40));
    try {
      SOC.mUnsub && SOC.mUnsub();
    } catch (x) {}
    SOC.mUnsub = dmSub(SOC.open);
  }
  let n = 0;
  const t = setInterval(() => {
    if (go() || ++n > 40) clearInterval(t);
  }, 150);
}
/* кнопка поиска видна только в открытом чате */
function msgsSearchBtn() {
  const b = $('chsrch');
  if (b) b.hidden = !SOC.open;
  if (SOC.open && $('dmsr')._id && $('dmsr')._id !== SOC.open) dmSrShow(false);
}
/* убрать поиск */
function chatCloseSearch() {
  dmSrShow(false);
  const b = $('chsrch');
  if (b) b.hidden = true;
}
/* боковое окно поиска по всему серверу */
function svPaneSearch() {
  const P = $('svp');
  P.hidden = false;
  P.dataset.th = '';
  if (P.querySelector('.vxsr') && P._sid === SV.sid) return;
  P._sid = SV.sid;
  P.innerHTML =
    `<div class="svn"><b>${esc(tr('Search messages'))}</b><button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div>` +
    srPanel('sv');
  setTimeout(() => {
    const i = P.querySelector('.vxsrq');
    if (i) i.focus();
  }, 30);
}
/* #группы: значок при создании, добавить друзей позже, слушать вместе из шапки */
const GRI = { ic: '', e: '' },
  GRIC = [
    '🎧',
    '🎵',
    '🎶',
    '🎸',
    '🥁',
    '🎹',
    '🎤',
    '🎷',
    '💿',
    '📻',
    '🔥',
    '⚡',
    '🌙',
    '✨',
    '💜',
    '🌈',
    '🚀',
    '🎮',
    '🍕',
    '☕',
    '🐱',
    '👾'
  ];
function grEmo(e) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    a = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#a855f7',
    g = x.createRadialGradient(40, 32, 8, 64, 64, 96);
  g.addColorStop(0, a);
  g.addColorStop(1, '#120a22');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  x.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(e, 64, 70);
  return c.toDataURL('image/jpeg', 0.9);
}
function grIcDraw() {
  const v = $('gricv'),
    L = $('gricl');
  if (!v || !L) return;
  v.innerHTML = GRI.ic ? `<img src="${GRI.ic}" alt="">` : ico('users');
  if (!L.firstChild)
    L.innerHTML =
      GRIC.map(e => `<button type="button" data-gric="${e}">${e}</button>`).join('') +
      `<button type="button" data-gric="pic" aria-label="${esc(tr('Upload a picture'))}" title="${esc(tr('Upload a picture'))}">${ico('image')}</button><input type="file" id="grpf" accept="image/*" hidden>`;
  L.querySelectorAll('[data-gric]').forEach(b => b.classList.toggle('on', b.dataset.gric === GRI.e));
}
$('svqb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-gric]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.gric === 'pic') {
      $('grpf').click();
      return;
    }
    const v = b.dataset.gric;
    if (GRI.e === v) {
      GRI.e = '';
      GRI.ic = '';
    } else {
      GRI.e = v;
      GRI.ic = grEmo(v);
    }
    grIcDraw();
  },
  true
);
$('svqb').addEventListener(
  'change',
  async e => {
    if (e.target.id !== 'grpf') return;
    e.stopPropagation();
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const im = await imgShrink(f, 160, 60000);
    if (!im) {
      toast(tr('This picture can’t be sent'));
      return;
    }
    GRI.ic = im;
    GRI.e = 'pic';
    grIcDraw();
  },
  true
);
/* добавление друзей в готовую группу: приглашение приходит в личный чат */
async function grAdd(s) {
  const d = SV.d[s];
  if (!d) return;
  const u = myUid(),
    M = SV.mem[s] || {},
    n = Object.keys(M).length;
  const fr = Object.entries(SOC.fr)
    .filter(([, f]) => f.st === 'ok')
    .map(([id]) => pairOther(id, u))
    .filter(x => !M[x]);
  const U = {};
  await Promise.all(fr.map(async x => (U[x] = (await userGet(x)) || {})));
  const pick = new Set(),
    room = Math.max(0, 15 - n);
  $('svq').querySelector('h2').textContent = tr('Add friends');
  $('svqb').innerHTML = fr.length
    ? `<h4 class="grh">${esc(tr('Friends'))}<small id="grcnt">0/${room}</small></h4><div class="grl">${fr.map(x => `<button class="adcr" data-ga="${esc(x)}" role="switch" aria-checked="false"><span>${avHtml({ name: U[x].name || U[x].handle, col: U[x].col, av: U[x].av }, 30)} <b>${esc(U[x].name || U[x].handle || '?')}</b></span><i class="adsw"></i></button>`).join('')}</div><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="graok">${esc(tr('Invite'))}</button></div>`
    : `<p class="hint chemp">${esc(tr('Nothing found'))}</p>`;
  showAnim($('svq'));
  $('svqb').onclick = async e => {
    const b = e.target.closest('[data-ga]');
    if (b) {
      const x = b.dataset.ga;
      pick.has(x) ? pick.delete(x) : pick.size < room ? pick.add(x) : toast(tr('Up to 15 people in a group'));
      b.setAttribute('aria-checked', pick.has(x));
      b.querySelector('.adsw').classList.toggle('on', pick.has(x));
      $('grcnt').textContent = pick.size + '/' + room;
      return;
    }
    if (!e.target.closest('#graok')) return;
    if (!pick.size) {
      toast(tr('Pick at least one friend'));
      return;
    }
    const ok = $('graok');
    ok.disabled = true;
    try {
      const code = svId(10);
      await FB.db.collection('svinv').doc(code).set({ sid: s, n: d.n, by: u, at: Date.now() });
      const url = location.origin + location.pathname + '#sv=' + code,
        was = SOC.open;
      for (const x of pick) {
        SOC.open = pairId(u, x);
        await msgSend({ text: trf('Join my group “{n}”: {url}', { n: d.n, url }) });
      }
      SOC.open = was;
      vxHide('svq');
      toast(tr('Invitations sent'));
    } catch (err) {
      svErr(err);
    } finally {
      ok.disabled = false;
    }
  };
}
/* слушать вместе из шапки: открывается музыкальная комната, ссылка идёт в чат группы */
async function grListen(s) {
  if (T) {
    showAnim($('tog'));
    return;
  }
  const c = (svChs(s, 't')[0] || [])[0];
  if (!c) return;
  await togHost();
  const t0 = Date.now();
  const w = setInterval(async () => {
    if (T && T.code) {
      clearInterval(w);
      if (SV.sid !== s) return;
      if (SV.cid !== c) svChan(c);
      await svSend({ text: togLink() });
      showAnim($('tog'));
    } else if (Date.now() - t0 > 9000 || (!T && Date.now() - t0 > 1500)) clearInterval(w);
  }, 250);
}
/* слушать вместе и добавить друзей */
function gcHeadMore() {
  const h = $('svh'),
    s = SV.sid;
  if (!h || !s || !gcIs(s) || $('svd').hidden) return;
  const b = h.querySelector('[data-gcall]');
  if (!b) return;
  if (!h.querySelector('[data-gclis]'))
    h.querySelector('[data-gcvid]').insertAdjacentHTML(
      'afterend',
      `<button class="g" data-gclis aria-label="${esc(tr('Listen together'))}" title="${esc(tr('Listen together'))}">${ico('note')}</button><button class="g" data-gcadd aria-label="${esc(tr('Add friends'))}" title="${esc(tr('Add friends'))}">${ico('userplus')}</button>`
    );
  const l = h.querySelector('[data-gclis]');
  if (l) l.classList.toggle('gclive', !!T);
}
$('svd').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-gclis],[data-gcadd]');
    if (!b) return;
    e.stopPropagation();
    if (b.hasAttribute('data-gclis')) grListen(SV.sid);
    else grAdd(SV.sid);
  },
  true
);
/* #ветки: быстрая «Ответить в ветке» на каждом сообщении, живые ветки под каналом, карточки ссылок внутри. Ответы остаются в ветке и не засоряют канал */
const svAud = m =>
  !!(
    m &&
    ((m.file && (isAud(m.file.type) || isAud(m.file.n))) ||
      /(soundcloud\.com|audius\.co|youtu\.?be|#t=)/.test(String(m.text || '')))
  );
const svThLbl = m => tr(svAud(m) ? 'Discuss the track' : 'Reply in the thread');
function svThNest() {
  const C = $('svc');
  if (!C) return;
  C.querySelectorAll('.svthn').forEach(x => x.remove());
  if (!SV.cid || svIsFo(SV.cid)) return;
  const b = C.querySelector(`[data-svch="${CSS.escape(SV.cid)}"]`);
  if (!b) return;
  const L = (SV.msgs || [])
    .filter(m => +m.tn > 0)
    .sort((a, b) => (+b.tl || 0) - (+a.tl || 0))
    .slice(0, 4);
  if (!L.length) return;
  b.insertAdjacentHTML(
    'afterend',
    `<div class="svthn" role="list">${L.map(
      m =>
        `<button type="button" role="listitem" data-svth="${esc(m.id)}" class="${SV.th && SV.th.id === m.id ? 'on' : ''}"><span>${esc(
          (
            svFoTitle(m)
              .replace(/https?:\/\/\S+/g, '')
              .trim() ||
            (lpUrl(m.text) && new URL(lpUrl(m.text)).hostname.replace(/^www\./, '')) ||
            svFoTitle(m)
          ).slice(0, 48)
        )}</span><i>${+m.tn}</i></button>`
    ).join('')}</div>`
  );
}
/* кнопка «Ответить в ветке» */
function svMsgsThreadBtn() {
  const L = $('svl');
  if (L && SV.cid && !svIsFo(SV.cid))
    for (const a of L.querySelectorAll('.svac')) {
      if (a.querySelector('[data-svm="th"]')) continue;
      const more = a.querySelector('[data-svm="more"]');
      if (!more) continue;
      const id = (a.closest('[data-m]') || { dataset: {} }).dataset.m,
        l = svThLbl(SV.msgs.find(x => x.id === id));
      more.insertAdjacentHTML(
        'beforebegin',
        `<button class="g" data-svm="th" aria-label="${esc(l)}" title="${esc(l)}">${ico('chat')}</button>`
      );
    }
  try {
    svThNest();
  } catch (e) {}
}
/* ветки под каналами */
function svDrawThreads() {
  try {
    svThNest();
  } catch (e) {}
  const say = $('svsay');
  if (say && SV.cid && svIsFo(SV.cid)) say.hidden = true;
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('#svl [data-svm="th"]');
    if (!b) return;
    e.stopPropagation();
    const id = (b.closest('[data-m]') || { dataset: {} }).dataset.m;
    if (id) svThOpen(id);
  },
  true
);
/* карточки ссылок и число ответов */
function svThLinks() {
  const B = $('svthl');
  if (!B) return;
  for (const m of SV.thm || []) {
    const L = typeof m.text === 'string' && lpUrl(m.text);
    if (!L) continue;
    const tx = B.querySelector(`[data-m="${CSS.escape(m.id)}"] .svtx`);
    if (!tx || (tx.nextElementSibling && tx.nextElementSibling.classList.contains('vxlp'))) continue;
    tx.insertAdjacentHTML('afterend', lpCard(L, false));
    lpWatch(tx.nextElementSibling);
  }
  const h = $('svp') && $('svp').querySelector('.svn b');
  if (h && SV.th) {
    /* показаны не все ответы — берём счётчик с самого сообщения */
    const got = (SV.thm || []).length,
      n = got >= SV.th.lim ? Math.max(got, +((SV.msgs || []).find(x => x.id === SV.th.id) || SV.th.m).tn || 0) : got;
    h.innerHTML = `${ico('chat')} ${esc(tr('Thread'))}${n ? ` <i class="svthc">${n}</i>` : ''}`;
  }
}
