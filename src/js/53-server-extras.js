/* ─── Поднять руку, форумы, приветствие, тайм-аут, вебхуки, наклейки ─── */
/* #голосовые каналы: поднять руку, чтобы попросить слово. Едет вместе с состоянием микрофона, напрямую между людьми */
IC.hand =
  '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.3 16a1.6 1.6 0 0 1 2.5-2l2.2 2"/>';
ME.hand = false;
const svHandOf = u => (u === SV.uid ? !!ME.hand : !!((SVV.pcs.get(u) || {}).st || {}).h);
const svHandMod = (u, s) => {
  const d = svD(s),
    m = (SV.mem[s] || {})[u];
  return !!d && (d.own === u || svHas(m, (d.P || {}).adm) || svHas(m, (d.P || {}).kick));
};
function svHandSet(on) {
  ME.hand = !!on;
  mePush();
  svvDraw();
  svDraw();
}
/* кто-то с правом перемещать людей опустил мою руку */
function svHandLow(p) {
  const u = String((p && p.id) || '').replace(/^s:/, '');
  if (!SVV.ch || !u || !svHandMod(u, SVV.sid) || !ME.hand) return;
  svHandSet(false);
  toast(tr('Your hand was lowered'));
}
/* поднятые руки */
function svvDrawHands() {
  for (const [u, p] of SVV.pcs) {
    const h = !!(p.st || {}).h;
    if (h && !p._h && SVV.ch) toast(trf('{name} raised a hand', { name: svU(u).name || '?' }));
    p._h = h;
  }
  const G = $('svsg');
  if (!G) return;
  for (const f of G.children) {
    const u = f.dataset.u;
    if (!u) continue;
    let b = f.querySelector('.svhand');
    if (!b) {
      f.insertAdjacentHTML('beforeend', `<button class="svhand" data-hand="${esc(u)}" hidden>${ico('hand')}</button>`);
      b = f.querySelector('.svhand');
    }
    const on = svHandOf(u),
      mine = u === SV.uid;
    b.hidden = !on;
    const l = mine || svHandMod(SV.uid, SVV.sid) ? 'Lower the hand' : 'Raise a hand';
    b.setAttribute('aria-label', tr(l));
    b.title = tr(on ? l : 'Raise a hand');
  }
}
$('svsg').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-hand]');
    if (!b) return;
    e.stopPropagation();
    const u = b.dataset.hand;
    if (u === SV.uid) {
      svHandSet(false);
      return;
    }
    const p = SVV.pcs.get(u);
    if (p && svHandMod(SV.uid, SVV.sid)) rpSend(p, { t: 'lh' });
  },
  true
);
/* рука рядом с именем в списке каналов */
/* поднятые руки */
function svDrawHands() {
  const C = $('svc');
  if (!C || !SVV.ch) return;
  C.querySelectorAll('.svvu[data-svu]').forEach(r => {
    const on = svHandOf(r.dataset.svu),
      i = r.querySelector('.svhi');
    if (on && !i)
      (r.querySelector('b') || r).insertAdjacentHTML(
        'afterend',
        `<span class="svhi" title="${esc(tr('Raise a hand'))}">${ico('hand')}</span>`
      );
    else if (!on && i) i.remove();
  });
}
/* #каналы-форумы: каждое сообщение — тема, первая строка — заголовок, ответы в ветке */
const svIsFo = (c, s) => !!(((svD(s) || {}).ch || {})[c] || {}).fo;
const svFoTitle = m => {
  const t = splMask(m.text)
    .split('\n')[0]
    .replace(/[*_~`|>]/g, '')
    .trim();
  return t || (m.img ? tr('Photo') : m.file ? m.file.n : m.voice ? tr('Voice message') : tr('sticker'));
};
/* каналы-форумы */
function svDrawForums() {
  const fo = SV.cid && svIsFo(SV.cid);
  $('svl').classList.toggle('fo', !!fo);
  if (fo) {
    const h = $('svh'),
      i = h && h.querySelector(':scope>svg');
    if (i && !h.dataset.foi) {
      h.dataset.foi = 1;
      i.outerHTML = ico('chat');
    }
  } else if ($('svh')) delete $('svh').dataset.foi;
  const C = $('svc');
  if (C)
    C.querySelectorAll('[data-svch]').forEach(b => {
      if (!svIsFo(b.dataset.svch)) return;
      const i = b.querySelector('svg');
      if (i && !b.dataset.foi) {
        b.dataset.foi = 1;
        i.outerHTML = ico('chat');
      }
    });
}
/* выключатель в редакторе канала, рядом с «Каналом» */
let svFoOb = null;
const svFoSw = c =>
  `<div id="svfo" data-c="${esc(c)}">${vxSw('svfosw', svIsFo(c), 'Forum', 'Every message here becomes a topic with its own replies')}</div>`;
/* переключатель «Форум» */
function svChEdForum(c) {
  const add = () => {
    const B = $('svqb');
    if (!B || $('svfo') || !svD() || !svD().ch[c] || svD().ch[c].t !== 't' || !svCan('ch')) return;
    const a = $('svchan');
    a ? a.insertAdjacentHTML('afterend', svFoSw(c)) : B.insertAdjacentHTML('afterbegin', svFoSw(c));
  };
  add();
  if (svFoOb) svFoOb.disconnect();
  svFoOb = new MutationObserver(() => {
    if ($('svq').hidden) {
      svFoOb.disconnect();
      return;
    }
    add();
  });
  svFoOb.observe($('svqb'), { childList: true });
}
$('svqb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#svfosw');
    if (!b) return;
    e.stopPropagation();
    const c = b.closest('#svfo').dataset.c,
      d = svD();
    if (!d || !d.ch[c] || !svCan('ch')) return;
    const ch = JSON.parse(JSON.stringify(d.ch));
    if (ch[c].fo) delete ch[c].fo;
    else ch[c].fo = 1;
    svUpd({ ch }, 'channel', svChX(c, { ch })).then(() => {
      const x = $('svfo');
      if (x) x.outerHTML = svFoSw(c);
      if (SV.cid === c) svMsgs();
      svDraw();
    });
  },
  true
);
/* #приветствие новичков: владелец пишет текст, новый участник видит его один раз; в выбранном канале все видят «… теперь на сервере» */
vxDlg('svwel', 'Welcome', '');
const svWelSeen = () => libR('voxelify-svwel:' + SV.uid, {});
function svWelCheck() {
  const s = SV.sid,
    d = svD(s),
    m = svMe(s);
  if (!s || !d || !m || !SV.uid) return;
  const o = svWelSeen();
  if (o[s]) return;
  o[s] = 1;
  libW('voxelify-svwel:' + SV.uid, o);
  const fresh = d.own !== SV.uid && Date.now() - (+m.at || 0) < 15 * 60000;
  if (!fresh) return;
  const c = d.welc;
  if (c && (d.ch || {})[c] && svWrite(c, s) && FB) {
    const R = svRef(s),
      at = Date.now(),
      B = FB.db.batch();
    B.set(
      R.collection('c')
        .doc(c)
        .collection('m')
        .doc(at.toString(36) + svId(4)),
      { from: SV.uid, at, text: '/joined' }
    );
    B.set(R.collection('st').doc(c), { at, from: SV.uid, men: [], all: false, rm: [] });
    B.commit().catch(() => {});
  }
  if (String(d.wel || '').trim()) svWelShow(s);
}
/* Окно приветствия новичка. Все шаги по порядку */
function svWelShow(s) {
  svWelShowMain(s);
  /* кнопка «Выбрать роли» */
  svWelPick(s);
  /* вопросы при входе */
  svWelAsk(s);
}
/* основа: окно приветствия новичка */
function svWelShowMain(s) {
  const d = svD(s);
  if (!d) return;
  const D = $('svwel');
  D.querySelector('h2').textContent = tr('Welcome');
  const n = Object.keys(SV.mem[s] || {}).length;
  $('svwelb').innerHTML =
    `<div class="svwel"><span class="svwi">${svPic(d, 72)}</span><h3>${esc(d.n)}</h3><small>${esc(trf('Members: {n}', { n }))}</small><div class="svwt">${svLink(String(d.wel || '').slice(0, 500))}</div><button class="tgbig" data-vxx>${esc(tr('Start chatting'))}</button></div>`;
  showAnim(D);
}
/* приветствие новичка */
function svDrawWelcome() {
  if (!$('svd').hidden)
    try {
      svWelCheck();
    } catch (e) {}
}
/* «… теперь на сервере» рисуется на языке читающего */
/* «присоединился к серверу» */
function svMsgsJoined() {
  const L = $('svl');
  if (!L) return;
  for (const m of SV.msgs) {
    if (m.text !== '/joined') continue;
    const el = L.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el || el.classList.contains('svjr')) continue;
    const u = svU(m.from);
    el.className = 'svmg svjr';
    el.innerHTML = `<div class="svjn">${ico('userplus')}<span><b data-svu="${esc(m.from)}">${esc(u.name || u.handle || '')}</b> ${esc(tr('joined the server'))}</span><small>${esc(hhmm(m.at))}</small></div>`;
  }
}
/* настройки: приветствие и канал для новых участников */
/* приветствие новичков */
function svSetWelcome() {
  const B = $('svsb'),
    d = svD();
  if (!B || !d || $('sswel') || d.g || !svCan('adm')) return;
  const chs = svChs(SV.sid, 't');
  B.insertAdjacentHTML(
    'beforeend',
    `<div id="sswel"><h4>${esc(tr('Welcome'))}</h4><label class="fld"><span>${esc(tr('Greeting for new members'))}</span><textarea id="sswelt" class="num txt" rows="3" maxlength="500" placeholder="${esc(tr('Hi! Read the rules and say hello in the chat.'))}">${esc(d.wel || '')}</textarea><small class="hint">${esc(tr('A new member sees it once, right after joining.'))}</small></label><label class="fld"><span>${esc(tr('Channel for “joined the server”'))}</span><select id="sswelc" class="num txt"><option value="">${esc(tr('Nowhere'))}</option>${chs.map(([c, x]) => `<option value="${esc(c)}"${d.welc === c ? ' selected' : ''}>#${esc(x.n)}</option>`).join('')}</select></label><button class="tg" id="sswelp">${esc(tr('Preview'))}</button></div>`
  );
}
$('svsb').addEventListener('change', e => {
  if (e.target.id === 'sswelt') {
    const v = e.target.value.trim().slice(0, 500);
    if (v !== (svD().wel || '')) svUpd({ wel: v });
  } else if (e.target.id === 'sswelc') svUpd({ welc: e.target.value });
});
$('svsb').addEventListener('click', e => {
  if (e.target.closest('#sswelp')) {
    const t = $('sswelt');
    if (t && t.value.trim() !== (svD().wel || '')) svD().wel = t.value.trim().slice(0, 500);
    svWelShow(SV.sid);
  }
});
/* #качество показа экрана: выбирается в настройках голоса, бесплатно для всех. Каждому картинка идёт напрямую, поэтому высокому качеству нужен быстрый интернет */
const SCRQ = {
  auto: { l: 'Auto' },
  p720: { w: 1280, h: 720, f: 30, b: 2500000, l: '720p' },
  p1080: { w: 1920, h: 1080, f: 30, b: 4500000, l: '1080p' },
  p1080h: { w: 1920, h: 1080, f: 60, b: 7000000, l: '1080p 60' },
  p1440h: { w: 2560, h: 1440, f: 60, b: 10000000, l: '1440p 60' }
};
const scrQ = () => {
  const k = libR('voxelify-scrq', 'auto');
  return SCRQ[k] ? k : 'auto';
};
function scrCons() {
  const q = SCRQ[scrQ()];
  return {
    video: q.w
      ? { width: { ideal: q.w }, height: { ideal: q.h }, frameRate: { ideal: q.f, max: q.f } }
      : { frameRate: { ideal: 30 } },
    audio: true
  };
}
/* картинка уходит в выбранном размере и скорости; играм — плавность, тексту — чёткость при 30 */
function scrBit() {
  const q = SCRQ[scrQ()],
    v = ME.scr && ME.scr.getVideoTracks()[0];
  if (!v) return;
  try {
    v.contentHint = q.f === 60 ? 'motion' : 'detail';
  } catch (e) {}
  if (!q.b) return;
  for (const p of ME.peers.values()) {
    const t = p.tx && p.tx[2];
    if (!t || !t.sender || t.sender.track !== v) continue;
    try {
      const r = t.sender.getParameters();
      if (!r.encodings || !r.encodings.length) r.encodings = [{}];
      r.encodings[0].maxBitrate = q.b;
      r.encodings[0].maxFramerate = q.f;
      t.sender.setParameters(r).catch(() => {});
    } catch (e) {}
  }
}
mePush = (f =>
  function () {
    const r = f.apply(this, arguments);
    setTimeout(scrBit, 450);
    return r;
  })(mePush);
async function scrSet(k) {
  libW('voxelify-scrq', k);
  const v = ME.scr && ME.scr.getVideoTracks()[0];
  if (v && navigator.mediaDevices.getDisplayMedia) {
    try {
      await v.applyConstraints(scrCons().video);
    } catch (e) {}
  }
  scrBit();
  voDraw();
}
voDraw = (f =>
  async function () {
    const r = await f.apply(this, arguments);
    const B = $('vodb');
    if (B && !$('voscq') && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
      const k = scrQ();
      B.insertAdjacentHTML(
        'beforeend',
        `<div class="fld"><span>${esc(tr('Screen sharing quality'))}</span><div class="seg" id="voscq">${Object.entries(SCRQ)
          .map(([q, x]) => `<button data-q="${q}" class="${q === k ? 'on' : ''}">${esc(q === 'auto' ? tr(x.l) : x.l)}</button>`)
          .join('')}</div></div>`
      );
    }
    return r;
  })(voDraw);
$('vodb').addEventListener('click', e => {
  const b = e.target.closest('#voscq [data-q]');
  if (b) scrSet(b.dataset.q);
});
/* #тайм-аут: модератор на время заставляет молчать. Человек читает, но не пишет и не говорит; выход и вход не помогают */
SV.tmo = {};
const svTo = (s, u) => {
  const x = (SV.tmo[s] || {})[u || SV.uid] || 0;
  return x > Date.now() ? x : 0;
};
/* тайм-ауты */
function svOnTimeouts(s, was) {
  if (!was && SV.un[s] && FB)
    SV.un[s].push(
      svRef(s)
        .collection('to')
        .onSnapshot(
          q => {
            const o = {};
            q.docs.forEach(d => {
              o[d.id] = +d.data().u || 0;
            });
            const was = svTo(s);
            SV.tmo[s] = o;
            if (!was && svTo(s)) {
              toast(trf('You are in a timeout until {t}', { t: hhmm(svTo(s)) }));
              if (SVV.sid === s && SVV.ch) svvLeave();
            }
            svDraw();
          },
          () => {}
        )
    );
}
function svToSet(u, ms, l) {
  const s = SV.sid;
  svRef(s)
    .collection('to')
    .doc(u)
    .set({ u: Date.now() + ms, by: SV.uid, at: Date.now() })
    .then(() => {
      svLog('timeout', u, l);
      if ((SV.v[s] || {})[u])
        svRef(s)
          .collection('v')
          .doc(u)
          .delete()
          .catch(() => {});
      toast(trf('{name} is in a timeout', { name: svU(u).name || '?' }));
    })
    .catch(svErr);
}
function svToOff(u) {
  const s = SV.sid;
  svRef(s)
    .collection('to')
    .doc(u)
    .delete()
    .then(() => svLog('untime', u))
    .catch(svErr);
}
const SVTO = [
  ['10 minutes', 6e5],
  ['1 hour', 36e5],
  ['1 day', 864e5],
  ['1 week', 6048e5]
];
/* на сколько: подменю пункта «Тайм-аут» в меню участника */
const svToItems = u => SVTO.map(([l, ms]) => ({ ic: 'timer', l: tr(l), f: () => svToSet(u, ms, l) }));
/* у кого тайм-аут: внизу написано, до какого времени; в голос не пускает */
/* тайм-аут вместо поля ввода */
function svDrawTimeout() {
  const t = SV.sid && SV.cid ? svTo(SV.sid) : 0;
  let n = $('svton');
  if (t) {
    if (!n) {
      $('svsay').insertAdjacentHTML('beforebegin', '<div id="svton" class="svton"></div>');
      n = $('svton');
    }
    $('svsay').hidden = true;
    n.hidden = false;
    const h = `${ico('timer')} ${esc(trf('You are in a timeout until {t}', { t: hhmm(t) }))}`;
    if (n._h !== h) {
      n._h = h;
      n.innerHTML = h;
    }
  } else if (n) n.hidden = true;
}
/* #вебхуки: секретная ссылка, которая пишет в канал. Подходят сервисы, понимающие формат вебхуков Discord (поля content и username); воркер проверяет секрет и публикует сообщение */
const svHkUrl = (s, id, tok) => AUTH3().worker.replace(/\/$/, '') + '/hook/' + s + '/' + id + '/' + tok;
async function svSha(t) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
    .map(x => x.toString(16).padStart(2, '0'))
    .join('');
}
SV.hk = {};
async function svHkLoad() {
  const s = SV.sid;
  try {
    const q = await svRef(s).collection('hk').get();
    SV.hk[s] = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at);
  } catch (e) {
    SV.hk[s] = null;
  }
  svHkDraw();
}
/* Список вебхуков. Все шаги по порядку */
function svHkDraw() {
  svHkDrawMain();
  /* кнопка «Изменить» */
  svHkEdit();
}
/* основа: список вебхуков */
function svHkDrawMain() {
  const B = $('sshk');
  if (!B) return;
  const s = SV.sid,
    L = SV.hk[s],
    d = svD();
  B.innerHTML =
    `<h4>${esc(tr('Webhooks'))}</h4><p class="hint">${esc(tr('A secret link that posts messages into a channel. Services that can send to Discord webhooks work with it too.'))}</p>` +
    (L === undefined
      ? '<p class="hint">…</p>'
      : L === null
        ? `<p class="hint">${esc(tr('Not allowed.'))}</p>`
        : L.map(
            h =>
              `<div class="sshk"><span>${ico('clip')}</span><b>${esc(h.n)}</b><small>#${esc(((d.ch || {})[h.c] || {}).n || '?')}</small><button class="g" data-hkx="${esc(h.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button></div>`
          ).join('') +
          (L.length < 10 ? `<button class="tg" data-hka="new">${ico('plus')} ${esc(tr('New webhook'))}</button>` : ''));
}
function svHkNew() {
  const s = SV.sid,
    chs = svChs(s, 't');
  if (!chs.length) return;
  $('svq').querySelector('h2').textContent = tr('New webhook');
  $('svqb').innerHTML =
    `<label class="fld"><span>${esc(tr('Name'))}</span><input id="hkn" class="num txt" maxlength="40" placeholder="${esc(tr('News bot'))}"></label><label class="fld"><span>${esc(tr('Channel'))}</span><select id="hkc" class="num txt">${chs.map(([c, x]) => `<option value="${esc(c)}"${c === SV.cid ? ' selected' : ''}>#${esc(x.n)}</option>`).join('')}</select></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="hkok">${esc(tr('Create'))}</button></div>`;
  showAnim($('svq'));
  $('hkok').onclick = async () => {
    const n = $('hkn').value.trim().slice(0, 40),
      c = $('hkc').value;
    if (!n || !c) return;
    $('hkok').disabled = true;
    const id = svId(10),
      tok = svId(32);
    try {
      await svRef(s)
        .collection('hk')
        .doc(id)
        .set({ c, n, tk: await svSha(tok), by: SV.uid, at: Date.now() });
      svLog('webhook', '', n);
      svHkShow(s, id, tok, n);
      svHkLoad();
    } catch (e) {
      svErr(e);
      $('hkok').disabled = false;
    }
  };
}
/* ссылка показывается один раз: хранится только её отпечаток */
function svHkShow(s, id, tok, n) {
  const u = svHkUrl(s, id, tok);
  $('svq').querySelector('h2').textContent = n;
  $('svqb').innerHTML =
    `<p class="hint">${esc(tr('Copy the link now: it is shown only once. Whoever has it can post into the channel.'))}</p><input class="num txt" id="hku" readonly value="${esc(u)}"><div class="set-actions"><button class="cancel" id="hktest">${ico('send')} ${esc(tr('Send a test'))}</button><button id="hkcp">${ico('copy')} ${esc(tr('Copy'))}</button></div><details class="sshkx"><summary>${esc(tr('How to send'))}</summary><pre class="svpre">POST ${esc(u)}
Content-Type: application/json

{"content": "Hello!", "username": "${esc(n)}"}</pre></details>`;
  $('hkcp').onclick = () =>
    navigator.clipboard &&
    navigator.clipboard
      .writeText(u)
      .then(() => toast(tr('Copied')))
      .catch(() => {});
  $('hku').onfocus = e => e.target.select();
  /* проверочное сообщение той же ссылкой; ответа браузер не видит, поэтому смотреть нужно в канал */
  $('hktest').onclick = async e => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await fetch(u, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ content: '🎧 Voxelify' }) });
      toast(tr('Test sent. Look in the channel.'));
    } catch (x) {
      svErr(x);
    }
    setTimeout(() => (b.disabled = false), 3000);
  };
}
/* вебхуки */
function svSetHooks() {
  const B = $('svsb'),
    d = svD();
  if (!B || !d || $('sshk') || d.g || !svCan('adm') || !AUTH3().worker) return;
  B.insertAdjacentHTML('beforeend', '<div id="sshk"></div>');
  svHkDraw();
  if (SV.hk[SV.sid] === undefined) svHkLoad();
}
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-hka],[data-hkx]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.hka) svHkNew();
    else {
      const id = b.dataset.hkx;
      ask(
        'Delete this webhook? Its link stops working.',
        async () => {
          try {
            await svRef(SV.sid).collection('hk').doc(id).delete();
            svLog('hkdel', '', ((SV.hk[SV.sid] || []).find(x => x.id === id) || {}).n);
            svHkLoad();
          } catch (x) {
            svErr(x);
          }
        },
        'Delete',
        true
      );
    }
  },
  true
);
/* сообщение от вебхука: своё имя и значок, профиля за ним нет */
/* имена вебхуков */
function svMsgsHookNames() {
  SV.us = SV.us || {};
  for (const m of SV.msgs)
    if (/^hk:/.test(m.from || '')) SV.us[m.from] = { name: String(m.hn || tr('Webhook')).slice(0, 40), handle: '' };
}
/* метка «Вебхук» */
function svMsgsHooks() {
  const L = $('svl');
  if (!L) return;
  for (const m of SV.msgs) {
    if (!/^hk:/.test(m.from || '')) continue;
    const el = L.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    el.querySelectorAll('[data-svu]').forEach(x => x.removeAttribute('data-svu'));
    const nm = el.querySelector('.svnm b');
    if (nm && !el.querySelector('.svbot')) nm.insertAdjacentHTML('afterend', `<span class="svbot">${esc(tr('Webhook'))}</span>`);
  }
}
/* #серверы: пересылка, имя для каждого сервера, предел людей в голосе, кто поставил реакцию, приглашения со сроком, роли на выбор, отложенные сообщения */

/* пересылка: сообщение уходит в другой канал, где вам можно писать, с именем автора сверху. Файлы живут в своём канале, поэтому сообщение с файлом не пересылается */
function svFwd(m) {
  const L = [];
  for (const s of SV.my) {
    const d = svD(s);
    if (!d) continue;
    for (const [c, x] of svChs(s, 't'))
      if (svWrite(c, s) && !(s === SV.sid && c === SV.cid)) L.push([s, c, (d.g ? '' : d.n + ' · ') + '#' + x.n]);
  }
  if (!L.length) {
    toast(tr('Nowhere to forward'));
    return;
  }
  $('svq').querySelector('h2').textContent = tr('Forward');
  $('svqb').innerHTML =
    `<label class="fld"><span>${esc(tr('Channel'))}</span><select id="fwc" class="num txt">${L.map(([s, c, n], i) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="fwok">${esc(tr('Forward'))}</button></div>`;
  showAnim($('svq'));
  $('fwok').onclick = async () => {
    const [s, c] = L[+$('fwc').value] || [];
    if (!s) return;
    $('fwok').disabled = true;
    const at = Date.now(),
      t = String(m.text || '');
    const o = {
      from: SV.uid,
      at,
      text: ['> ↪ ' + (svU(m.from).name || '?'), ...(t ? t.split('\n').map(x => '> ' + x) : [])].join('\n').slice(0, 2000)
    };
    if (m.img) o.img = m.img;
    if (m.stk) o.stk = m.stk;
    if (m.voice) {
      o.voice = m.voice;
      o.dur = +m.dur || 0;
    }
    try {
      const R = svRef(s),
        B = FB.db.batch();
      B.set(
        R.collection('c')
          .doc(c)
          .collection('m')
          .doc(at.toString(36) + svId(4)),
        o
      );
      B.set(R.collection('st').doc(c), { at, from: SV.uid, men: [], all: false, rm: [] });
      svSeen(s, c, at);
      await B.commit();
      vxHide('svq');
      toast(tr('Forwarded'));
    } catch (e) {
      svErr(e);
      $('fwok').disabled = false;
    }
  };
}

/* имя только для этого сервера: в профиле остаётся своё */
SV.usB = {};
function svNickApply() {
  const s = SV.sid,
    M = SV.mem[s] || {};
  SV.us = SV.us || {};
  for (const u in SV.us) {
    const x = SV.us[u];
    if (x && x._nk && (x._nk !== s || x._nn !== String((M[u] || {}).nick || ''))) SV.us[u] = SV.usB[u] || x;
  }
  for (const u in M) {
    const n = String(M[u].nick || '').slice(0, 32),
      x = SV.us[u];
    if (!n || !x || x._nk) continue;
    SV.usB[u] = x;
    SV.us[u] = { ...x, name: n, _nk: s, _nn: n };
  }
}
function svNickEd() {
  const s = SV.sid,
    m = svMe(s);
  if (!m) return;
  const base = (SV.usB[SV.uid] && SV.us[SV.uid] && SV.us[SV.uid]._nk ? SV.usB[SV.uid] : svU(SV.uid)).name || '';
  $('svq').querySelector('h2').textContent = tr('Nickname on this server');
  $('svqb').innerHTML =
    `<p class="hint">${esc(tr('Only this server sees it. Your profile keeps its name.'))}</p><input id="nki" class="num txt" maxlength="32" value="${esc(m.nick || '')}" placeholder="${esc(base)}" autocomplete="off"><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="nkok">${esc(tr('Save'))}</button></div>`;
  showAnim($('svq'));
  $('nkok').onclick = async () => {
    const v = $('nki').value.trim().slice(0, 32);
    if (v === String(m.nick || '')) {
      vxHide('svq');
      return;
    }
    try {
      await svRef(s).collection('mem').doc(SV.uid).update({ nick: v });
      m.nick = v;
      vxHide('svq');
      svDraw();
      if (SV.cid) svMsgs();
    } catch (e) {
      svErr(e);
    }
  };
}

/* роли, которые владелец разрешил брать самим (никогда не с правами) */
const svPickL = s => {
  const d = svD(s);
  if (!d) return [];
  const P = d.P || {},
    bad = new Set([].concat(P.adm || [], P.ch || [], P.kick || [], P.msg || []));
  return svRoles(s).filter(([r]) => (d.pick || []).includes(r) && !bad.has(r));
};
function svPickEd() {
  const s = SV.sid;
  $('svq').querySelector('h2').textContent = tr('Pick roles');
  const draw = () => {
    const m = svMe(s) || {};
    $('svqb').innerHTML =
      `<p class="hint">${esc(tr('Pick what you are into: roles show next to your name and can open channels.'))}</p>` +
      svPickL(s)
        .map(([r, x]) => {
          const on = (m.r || []).includes(r);
          return `<button class="adcr" data-pkr="${r}" role="switch" aria-checked="${on}"><span><b style="color:${esc(/^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '')}">${esc(x.n)}</b></span><i class="adsw${on ? ' on' : ''}"></i></button>`;
        })
        .join('') +
      `<div class="set-actions"><button data-vxx>${esc(tr('Done'))}</button></div>`;
  };
  draw();
  showAnim($('svq'));
  $('svqb').onclick = async e => {
    const b = e.target.closest('[data-pkr]');
    if (!b) return;
    const m = svMe(s);
    if (!m) return;
    const r = new Set(m.r || []),
      k = b.dataset.pkr;
    r.has(k) ? r.delete(k) : r.add(k);
    try {
      await svRef(s)
        .collection('mem')
        .doc(SV.uid)
        .update({ r: [...r].slice(0, 20) });
      m.r = [...r];
      draw();
      svDraw();
    } catch (x) {
      svErr(x);
    }
  };
}
/* роли, которые выбирают сами */
function svSetPick() {
  const B = $('svsb'),
    d = svD();
  if (!B || !d || d.g) return;
  const P = d.P || {},
    bad = new Set([].concat(P.adm || [], P.ch || [], P.kick || [], P.msg || []));
  B.querySelectorAll('.ssr[data-r]').forEach(x => {
    const r = x.dataset.r;
    if (bad.has(r) || !x.querySelector('.rb') || x.querySelector('[data-pk]')) return;
    const on = (d.pick || []).includes(r);
    x.insertAdjacentHTML(
      'beforeend',
      `<button class="adcr" data-pk="${r}" role="switch" aria-checked="${on}"><span><b>${esc(tr('Members pick it themselves'))}</b><small>${esc(tr('On joining and from the server menu'))}</small></span><i class="adsw${on ? ' on' : ''}"></i></button>`
    );
  });
}
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-pk]');
    if (!b) return;
    e.stopPropagation();
    const d = svD(),
      r = b.dataset.pk,
      l = new Set(d.pick || []);
    l.has(r) ? l.delete(r) : l.add(r);
    SV.ro = r;
    svUpd({ pick: [...l].slice(0, 20) });
  },
  true
);
/* кнопка «Выбрать роли» */
function svWelPick(s) {
  const D = $('svwel'),
    k = D && D.querySelector('.svwel [data-vxx]');
  if (!k || !svPickL(s).length) return;
  k.insertAdjacentHTML('beforebegin', `<button class="tg" id="svwpk">${ico('award')} ${esc(tr('Pick roles'))}</button>`);
  $('svwpk').onclick = () => {
    vxHide('svwel');
    setTimeout(svPickEd, 250);
  };
}

/* предел людей в голосовом канале; те, кому можно выгонять, всё равно войдут */
const SVLIM = [2, 3, 4, 5, 6, 7, 8, 9, 10];
let svLimC = '';
function svLimUI() {
  const c = svLimC,
    d = svD(),
    ch = d && (d.ch || {})[c],
    B = $('svqb');
  if (!ch || ch.t !== 'v' || !B || $('svlim')) return;
  const rb = B.querySelector(':scope>.rb');
  if (!rb) return;
  rb.insertAdjacentHTML(
    'beforebegin',
    `<div class="fld" id="svlim"><span>${esc(tr('People limit'))}</span><div class="svlimr">${SVLIM.map(n => `<button class="tg${Math.min(10, +ch.lim || 10) === n ? ' on' : ''}" data-lim="${n}">${n}</button>`).join('')}</div></div>`
  );
}
new MutationObserver(() => {
  if (svLimC) svLimUI();
}).observe($('svqb'), { childList: true });
/* дополнительные выключатели редактора перестают следить после закрытия и не попадают в следующее окно */
$('svq').addEventListener('vxclose', () => {
  svLimC = '';
  if (RV.ob) RV.ob.disconnect();
  if (svFoOb) svFoOb.disconnect();
});
$('svqb').addEventListener('click', async e => {
  const b = e.target.closest('[data-lim]');
  if (!b || !svLimC) return;
  const c = svLimC,
    ch = JSON.parse(JSON.stringify(svD().ch)),
    v = +b.dataset.lim;
  if (!ch[c]) return;
  b.parentNode.querySelectorAll('.tg').forEach(x => x.classList.toggle('on', x === b));
  if (v < 10) ch[c].lim = v;
  else delete ch[c].lim;
  try {
    await svRef(SV.sid).update({ ch });
    svLog('channel', '', svChX(c, { ch }));
    svD().ch = ch;
  } catch (x) {
    svErr(x);
  }
  svDraw();
});
/* канал полон: true, если нельзя */
function svvJoinFull(s, c) {
  const x = ((svD(s) || {}).ch || {})[c],
    n = +(x && x.lim) || 0;
  if (n && !(SVV.sid === s && SVV.ch === c) && svvIn(s, c).length >= n && !svCan('kick', s)) {
    toast(trf('This channel is full ({n} people)', { n }));
    return true;
  }
  return false;
}

/* кто поставил реакцию: имена при наведении, весь список по правой кнопке или долгому нажатию */
const svRxWho = (m, e) =>
  Object.entries(m.rx || {})
    .filter(([u, x]) => typeof x === 'string' && x.split(',').includes(e))
    .map(([u]) => svU(u).name || '?');
$('svl').addEventListener(
  'contextmenu',
  e => {
    const b = e.target.closest('.svrx [data-rx]');
    if (!b) return;
    const m = SV.msgs.find(x => x.id === (b.closest('[data-m]') || { dataset: {} }).dataset.m);
    if (!m) return;
    e.preventDefault();
    e.stopPropagation();
    const L = svRxWho(m, b.dataset.rx),
      r = b.getBoundingClientRect();
    showMenu(
      r.left,
      r.bottom + 4,
      L.slice(0, 20)
        .map(n => ({ ic: 'user', l: n, f: () => {} }))
        .concat(L.length > 20 ? [{ ic: 'users', l: trf('and {n} more', { n: L.length - 20 }), f: () => {} }] : [])
    );
  },
  true
);

/* приглашения с концом: на время или на число людей */
const SVIE = [
    ['Forever', 0],
    ['1 hour', 36e5],
    ['1 day', 864e5],
    ['1 week', 6048e5]
  ],
  SVIM = [0, 1, 5, 10, 25, 100];
/* ссылка со сроком и числом людей */
function svInvLimits() {
  const B = $('svqb');
  if (!B || $('ivx') || !$('svic')) return;
  B.insertAdjacentHTML(
    'beforeend',
    `<details class="svinvx" id="ivx"><summary>${esc(tr('A link with limits'))}</summary><label class="fld"><span>${esc(tr('Works for'))}</span><select id="ive" class="num txt">${SVIE.map(([l], i) => `<option value="${i}">${esc(tr(l))}</option>`).join('')}</select></label><label class="fld"><span>${esc(tr('How many people'))}</span><select id="ivm" class="num txt">${SVIM.map(n => `<option value="${n}">${n || esc(tr('No limit'))}</option>`).join('')}</select></label><div class="set-actions"><button id="ivok">${esc(tr('Create a link'))}</button></div></details>`
  );
  $('ivok').onclick = async () => {
    const s = SV.sid,
      d = svD(),
      ms = SVIE[+$('ive').value][1],
      max = +$('ivm').value,
      code = svId(10),
      o = { sid: s, n: d.n, by: SV.uid, at: Date.now() };
    if (ms) o.exp = Date.now() + ms;
    if (max) {
      o.max = max;
      o.u = 0;
    }
    if (!ms && !max) {
      $('ivx').open = false;
      return;
    }
    $('ivok').disabled = true;
    try {
      await FB.db.collection('svinv').doc(code).set(o);
      const url = location.origin + location.pathname + '#sv=' + code,
        I = B.querySelector('input');
      if (I) I.value = url;
      $('svic').onclick = () =>
        navigator.clipboard
          ? navigator.clipboard
              .writeText(url)
              .then(() => toast(tr('Copied')))
              .catch(() => toast(url))
          : toast(url);
      $('ivx').open = false;
      toast(tr('New link is ready'));
    } catch (e) {
      svErr(e);
    }
    $('ivok').disabled = false;
  };
}

/* отложенные сообщения: воркер публикует их в выбранное время (проверка раз в минуту) */
SV.lat = null;
SV.latT = 0;
const svLatWhen = t =>
  new Date(t).toLocaleString(cfg.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const svLatDl = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
async function svLatLoad() {
  if (!FB || !SV.uid || !AUTH3().worker) return;
  SV.latT = Date.now();
  try {
    const q = await FB.db.collection('later').where('by', '==', SV.uid).limit(100).get();
    SV.lat = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.when - b.when);
  } catch (e) {
    SV.lat = [];
  }
  svLatBar();
}
const svLatMine = () => (SV.lat || []).filter(x => x.sid === SV.sid && x.c === SV.cid && x.when > Date.now() - 90000);
function svLatBar() {
  let b = $('svlat');
  const L = svLatMine();
  if (!L.length || !SV.cid) {
    if (b) b.hidden = true;
    return;
  }
  if (!b) {
    $('svsay').insertAdjacentHTML('beforebegin', '<button id="svlat" class="svlat"></button>');
    b = $('svlat');
    b.onclick = svLatList;
  }
  b.hidden = false;
  b.innerHTML = `${ico('timer')} ${esc(trf('Scheduled: {n}', { n: L.length }))}`;
}
function svLatNew() {
  const s = SV.sid,
    c = SV.cid;
  if (!s || !c || !svWrite(c)) return;
  const t0 = Math.ceil((Date.now() + 36e5) / 3e5) * 3e5;
  $('svq').querySelector('h2').textContent = tr('Send later');
  $('svqb').innerHTML =
    `<label class="fld"><span>${esc(tr('Message'))}</span><textarea id="ltt" class="num txt" rows="4" maxlength="2000">${esc($('svt').value)}</textarea></label><label class="fld"><span>${esc(tr('When'))}</span><input id="ltw" type="datetime-local" class="num txt" value="${svLatDl(t0)}" min="${svLatDl(Date.now() + 6e4)}" max="${svLatDl(Date.now() + 29 * 864e5)}"></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="ltok">${esc(tr('Schedule'))}</button></div>`;
  showAnim($('svq'));
  $('ltok').onclick = async () => {
    const text = $('ltt').value.trim().slice(0, 2000),
      when = new Date($('ltw').value).getTime();
    if (!text) return;
    if (!(when > Date.now() + 30000 && when < Date.now() + 29.9 * 864e5)) {
      toast(tr('Pick a time in the next 30 days'));
      return;
    }
    $('ltok').disabled = true;
    const o = { sid: s, c, text, when, by: SV.uid, at: Date.now() },
      id = svId(14);
    try {
      await FB.db.collection('later').doc(id).set(o);
      SV.lat = [...(SV.lat || []), { id, ...o }].sort((a, b) => a.when - b.when);
      vxHide('svq');
      if ($('svt').value.trim() === text) {
        $('svt').value = '';
        svDr(svDrK(), '');
        svGrow();
      }
      svLatBar();
      toast(trf('Will be sent {t}', { t: svLatWhen(when) }));
    } catch (e) {
      svErr(e);
      $('ltok').disabled = false;
    }
  };
}
function svLatList() {
  $('svq').querySelector('h2').textContent = tr('Scheduled messages');
  const draw = () => {
    const L = svLatMine();
    if (!L.length) {
      vxHide('svq');
      svLatBar();
      return;
    }
    $('svqb').innerHTML =
      L.map(
        x =>
          `<div class="svlati"><span><small>${esc(svLatWhen(x.when))}</small><p>${esc(String(x.text).slice(0, 300))}</p></span><button class="g" data-ltx="${esc(x.id)}" aria-label="${esc(tr('Cancel sending'))}" title="${esc(tr('Cancel sending'))}">${ico('trash')}</button></div>`
      ).join('') + `<div class="set-actions"><button data-vxx>${esc(tr('Done'))}</button></div>`;
  };
  draw();
  showAnim($('svq'));
  $('svqb').onclick = async e => {
    const b = e.target.closest('[data-ltx]');
    if (!b) return;
    const id = b.dataset.ltx;
    try {
      await FB.db.collection('later').doc(id).delete();
      SV.lat = (SV.lat || []).filter(x => x.id !== id);
      draw();
      svLatBar();
    } catch (x) {
      svErr(x);
    }
  };
}

/* каждая отрисовка: прозвища, предел у голосовых каналов, кто поставил реакцию, строка отложенных */
/* кто поставил реакцию */
function svMsgsWho() {
  const L = $('svl');
  if (!L) return;
  for (const m of SV.msgs) {
    if (!m.rx) continue;
    const el = L.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    el.querySelectorAll('.svrx [data-rx]').forEach(b => {
      const w = svRxWho(m, b.dataset.rx);
      b.title = w.slice(0, 12).join(', ') + (w.length > 12 ? ' …' : '');
    });
  }
}
/* предел людей в голосовом канале, отложенные сообщения */
function svDrawLimits() {
  const C = $('svc'),
    d = svD();
  if (!C || !d) return;
  C.querySelectorAll('[data-svv]').forEach(b => {
    const c = b.dataset.svv,
      n = +((d.ch || {})[c] || {}).lim || 0;
    if (!n) return;
    let i = b.querySelector('i.cn');
    const t = svvIn(SV.sid, c).length + '/' + n;
    if (!i) {
      (b.querySelector('span') || b).insertAdjacentHTML('afterend', `<i class="cn"></i>`);
      i = b.querySelector('i.cn');
    }
    i.textContent = t;
    i.title = tr('People limit');
  });
  if (SV.cid && SV.uid && Date.now() - SV.latT > 120000) svLatLoad();
  else svLatBar();
}
/* #наклейки сервера: живые GIF, WebP или PNG для одного сервера. Участники шлют их там; в личных чатах нужен VIP (картинка едет внутри сообщения, друг видит её без сервера) */
SV.sk = {};
SV.skAll = {};
const SKMAX = 20,
  SKSZ = 380000;
const svSkOk = d => typeof d === 'string' && /^data:image\/(gif|webp|png);base64,/.test(d) && d.length <= 520000;
const svSkMay = s => svCan('ch', s);
/* одна наклейка по номеру (сообщения) или весь набор (окно выбора); помнятся до закрытия */
async function svSkGet(s, id) {
  SV.sk[s] = SV.sk[s] || {};
  if (id in SV.sk[s]) return SV.sk[s][id];
  SV.sk[s][id] = null;
  try {
    const x = await svRef(s).collection('sk').doc(id).get();
    SV.sk[s][id] = x.exists ? { id, ...x.data() } : false;
  } catch (e) {
    SV.sk[s][id] = false;
  }
  return SV.sk[s][id];
}
async function svSkList(s) {
  if (SV.skAll[s]) return SV.skAll[s];
  try {
    const q = await svRef(s).collection('sk').limit(SKMAX).get();
    SV.sk[s] = SV.sk[s] || {};
    const L = q.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(x => svSkOk(x.d))
      .sort((a, b) => a.at - b.at);
    L.forEach(x => (SV.sk[s][x.id] = x));
    SV.skAll[s] = L;
  } catch (e) {
    SV.skAll[s] = [];
  }
  return SV.skAll[s];
}
function svSkAdd() {
  const s = SV.sid;
  if (!svSkMay(s)) return;
  const L = SV.skAll[s] || [];
  if (L.length >= SKMAX) {
    toast(trf('Up to {n} stickers on a server', { n: SKMAX }));
    return;
  }
  const f = document.createElement('input');
  f.type = 'file';
  f.accept = 'image/gif,image/webp,image/png';
  f.onchange = () => {
    const x = f.files[0];
    if (!x) return;
    if (!/^image\/(gif|webp|png)$/.test(x.type)) {
      toast(tr('GIF, WebP or PNG only'));
      return;
    }
    if (x.size > SKSZ) {
      toast(trf('The sticker is too big: up to {n} KB', { n: Math.floor(SKSZ / 1000) }));
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      const d = String(r.result);
      if (!svSkOk(d)) {
        toast(tr('GIF, WebP or PNG only'));
        return;
      }
      $('svq').querySelector('h2').textContent = tr('New sticker');
      $('svqb').innerHTML =
        `<div class="svskpv"><img src="${d}" alt=""></div><label class="fld"><span>${esc(tr('Name'))}</span><input id="skn" class="num txt" maxlength="24" value="${esc(x.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 24))}"></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="skok">${esc(tr('Add'))}</button></div>`;
      showAnim($('svq'));
      $('skok').onclick = async () => {
        const n = $('skn').value.trim().slice(0, 24) || 'sticker',
          id = svId(10),
          o = { n, d, by: SV.uid, at: Date.now() };
        $('skok').disabled = true;
        try {
          await svRef(s).collection('sk').doc(id).set(o);
          svLog('sticker', '', n);
          SV.sk[s] = SV.sk[s] || {};
          SV.sk[s][id] = { id, ...o };
          SV.skAll[s] = [...(SV.skAll[s] || []), { id, ...o }];
          vxHide('svq');
          toast(tr('Sticker added'));
        } catch (e) {
          svErr(e);
          $('skok').disabled = false;
        }
      };
    };
    r.readAsDataURL(x);
  };
  f.click();
}
async function svSkDel(s, id) {
  try {
    await svRef(s).collection('sk').doc(id).delete();
    svLog('skdel', '', ((SV.skAll[s] || []).find(x => x.id === id) || {}).n);
    if (SV.sk[s]) SV.sk[s][id] = false;
    SV.skAll[s] = (SV.skAll[s] || []).filter(x => x.id !== id);
    if (SV.sid === s && SV.cid) svMsgs();
  } catch (e) {
    svErr(e);
  }
}
const svSkBtn = (x, a) =>
  `<button class="svskb" ${a}="${esc(x.id)}" aria-label="${esc(x.n || '')}" title="${esc(x.n || '')}"><img src="${x.d}" alt="" loading="lazy"></button>`;
/* окно выбора: набор сервера под обычными наклейками; в личных чатах с VIP — наборы всех моих серверов */
const stkPickS = stkPick;
stkPick = function (btn, cb) {
  stkPickS.apply(this, arguments);
  const p = $('stkp'),
    id = btn && btn.id;
  if (!p || (id !== 'svstk' && id !== 'chstk')) return;
  p.insertAdjacentHTML('beforeend', '<div class="svskp" id="svskp"><p class="hint">…</p></div>');
  const B = $('svskp'),
    place = () => {
      const r = btn.getBoundingClientRect();
      p.style.maxHeight = Math.max(220, r.top - 16) + 'px';
      p.style.overflowY = 'auto';
      p.style.top = Math.max(8, r.top - p.offsetHeight - 8) + 'px';
    };
  place();
  if (id === 'svstk') {
    const s = SV.sid;
    svSkList(s).then(L => {
      if (!B.isConnected) return;
      B.innerHTML = `<b>${esc(tr('Server stickers'))}</b><div class="svskg">${L.map(x => svSkBtn(x, 'data-svsk')).join('')}${svSkMay(s) && L.length < SKMAX ? `<button class="svskb add" data-svska="1" aria-label="${esc(tr('Add a sticker'))}" title="${esc(tr('Add a sticker'))}">${ico('plus')}</button>` : ''}</div>${!L.length && !svSkMay(s) ? `<small class="hint">${esc(tr('This server has no stickers of its own yet.'))}</small>` : ''}`;
      place();
    });
    B.onclick = e => {
      const a = e.target.closest('[data-svska]'),
        b = e.target.closest('[data-svsk]');
      if (!a && !b) return;
      e.stopPropagation();
      p.hidden = true;
      if (a) svSkAdd();
      else svSend({ sk: b.dataset.svsk });
    };
    B.oncontextmenu = e => {
      const b = e.target.closest('[data-svsk]');
      if (!b || !svSkMay(SV.sid)) return;
      e.preventDefault();
      e.stopPropagation();
      const s = SV.sid,
        k = b.dataset.svsk;
      p.hidden = true;
      ask('Delete this sticker from the server?', () => svSkDel(s, k), 'Delete', true);
    };
    return;
  }

  Promise.all(
    (SV.my || [])
      .filter(s => svD(s))
      .slice(0, 10)
      .map(async s => [s, await svSkList(s)])
  ).then(G => {
    if (!B.isConnected) return;
    G = G.filter(([, L]) => L.length);
    B.innerHTML = G.length
      ? G.map(
          ([s, L]) =>
            `<b>${esc(svD(s).n || '')}</b><div class="svskg">${L.map(x => svSkBtn(x, 'data-dmsk').replace('data-dmsk="', 'data-dmsk="' + esc(s) + '/')).join('')}</div>`
        ).join('')
      : `<b>${esc(tr('Server stickers'))}</b><small class="hint">${esc(tr('Your servers have no stickers of their own yet.'))}</small>`;
    place();
  });
  B.onclick = e => {
    const b = e.target.closest('[data-dmsk]');
    if (!b) return;
    e.stopPropagation();
    const [s, k] = b.dataset.dmsk.split('/'),
      x = (SV.sk[s] || {})[k];
    if (!x || !svSkOk(x.d)) return;
    p.hidden = true;
    msgSend({ ask: x.d });
  };
};
/* в канале сервера: сама наклейка или заметка, что её удалили */
/* наклейки сервера */
function svMsgsStickers() {
  const L = $('svl'),
    s = SV.sid;
  if (!L) return;
  for (const m of SV.msgs) {
    if (!m.sk) continue;
    const el = L.querySelector(`[data-m="${CSS.escape(m.id)}"]`),
      tx = el && el.querySelector('.svtx');
    if (!tx) continue;
    const x = (SV.sk[s] || {})[m.sk];
    if (x && svSkOk(x.d))
      tx.outerHTML = `<span class="chstk svskm"><img src="${x.d}" alt="${esc(x.n || '')}" title="${esc(x.n || '')}" loading="lazy"></span>`;
    else if (x === false) tx.innerHTML = `<small class="hint">${esc(tr('The sticker was deleted'))}</small>`;
    else if (x === undefined)
      svSkGet(s, m.sk).then(() => {
        if (SV.sid === s) svMsgs();
      });
  }
}
/* в личном чате: картинка пришла вместе с сообщением */
/* наклейки серверов */
function msgsStickers() {
  const box = $('chm');
  if (!box) return;
  for (const m of SOC.msgs || []) {
    if (!m.ask || !svSkOk(m.ask)) continue;
    const el = box.querySelector(`[data-mid="${CSS.escape(m.id)}"]`),
      tx = el && el.querySelector('.chtx');
    if (!tx) continue;
    el.classList.add('bare');
    tx.outerHTML = `<span class="chstk svskm"><img src="${m.ask}" alt="" loading="lazy"></span>`;
  }
}
PERKS.vip.push('Animated stickers from your servers in personal chats');
