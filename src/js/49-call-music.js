/* ─── Музыка в звонке, публичные серверы ─── */
/* #музыка в звонке или голосовом канале. Идёт по четвёртой линии соединения (для звука экрана) прямо из плеера, шумоподавление микрофона её не портит, и громкость у каждого своя. В звонке разрешает собеседник (или разрешил насовсем в настройках голоса), в голосовом канале решает сервер */
var MU = { on: false, tk: null, g: null, wait: 0, lastSpk: 0, mute: false, qt: 0 };
var MUO = { auto: false, vol: 80, send: 100, duck: true, q: 'hi' };
try {
  Object.assign(MUO, JSON.parse(localStorage.getItem('voxelify-mu') || '{}'));
} catch (e) {}
const muSave = () => {
  try {
    localStorage.setItem('voxelify-mu', JSON.stringify(MUO));
  } catch (e) {}
};
const MUQ = { n: 96000, hi: 160000, max: 256000 };
function muTrack() {
  if (MU.tk && MU.tk.readyState === 'live') return MU.tk;
  graph();
  if (!ctx || !an) return null;
  try {
    MU.g = ctx.createGain();
    MU.g.gain.value = 0;
    const d = ctx.createMediaStreamDestination();
    an.connect(MU.g);
    MU.g.connect(d);
    MU.tk = d.stream.getAudioTracks()[0];
    return MU.tk;
  } catch (e) {
    return null;
  }
}
function muGain() {
  if (MU.g && ctx) MU.g.gain.setTargetAtTime(MU.on ? Math.max(0, Math.min(1.5, MUO.send / 100)) : 0, ctx.currentTime, 0.05);
}
function muTk() {
  return MU.on && MU.tk && MU.tk.readyState === 'live' ? MU.tk : null;
}
/* линия музыки может нести стерео и больше данных; линия микрофона прежняя */
function muSdp(s) {
  try {
    const P = s.split(/(?=\r\nm=)/),
      A = P.map((x, i) => (/^\r\nm=audio/.test(x) ? i : -1)).filter(i => i >= 0);
    if (A.length < 2) return s;
    const i = A[A.length - 1],
      m = P[i].match(/a=rtpmap:(\d+) opus\/48000/i);
    if (!m) return s;
    P[i] = P[i].replace(new RegExp('a=fmtp:' + m[1] + ' [^\\r\\n]*'), x =>
      /stereo=1/.test(x) ? x : x + ';stereo=1;sprop-stereo=1;maxaveragebitrate=256000'
    );
    return P.join('');
  } catch (e) {
    return s;
  }
}
function muBit() {
  for (const p of ME.peers.values()) {
    const t = p.tx && p.tx[3];
    if (!t || !t.sender || !MU.tk || t.sender.track !== MU.tk) continue;
    try {
      const r = t.sender.getParameters();
      if (!r.encodings || !r.encodings.length) r.encodings = [{}];
      r.encodings[0].maxBitrate = MUQ[MUO.q] || MUQ.hi;
      t.sender.setParameters(r).catch(() => {});
    } catch (e) {}
  }
}
mePush = (f =>
  function () {
    const r = f.apply(this, arguments);
    setTimeout(muBit, 400);
    return r;
  })(mePush);
meStop = (f =>
  function () {
    const r = f.apply(this, arguments);
    if (!meUse() && MU.on) {
      MU.on = false;
      muGain();
    }
    return r;
  })(meStop);
const muWhere = () => (CALL.p && CALL.st === 'live' ? 'call' : SVV.ch ? 'sv' : '');
function muName(p) {
  if (!p) return '';
  const id = String(p.id);
  if (id.startsWith('s:')) return svU(id.slice(2)).name || '';
  const c = USERC[id];
  return (c && c.d && (c.d.name || c.d.handle)) || '';
}
/* правила сервера о музыке в его голосовых каналах */
const svMuR = s => Object.assign({ w: 'all', one: true, cap: 80, duck: true }, (svD(s) || {}).mu || {});
function svMuOk(s, u) {
  const r = svMuR(s),
    d = svD(s);
  if (!d || r.w === 'off') return false;
  if (r.w === 'all') return true;
  const m = (SV.mem[s] || {})[u];
  return d.own === u || svHas(m, (d.P || {}).adm) || svHas(m, (d.P || {}).mus);
}
SVPN.push(['mus', 'Play music in voice channels', 'When only roles with permission may play music']);
async function muStart() {
  const w = muWhere();
  if (!w) {
    toast(tr('The other person is not connected yet'));
    return;
  }
  if (ME.scr && ME.scr.getAudioTracks().length) {
    toast(tr('While the sound of the screen is shared, music can’t be sent'));
    return;
  }
  if (w === 'sv') {
    const s = SVV.sid,
      r = svMuR(s);
    if (r.w === 'off') {
      toast(tr('Music is turned off in this server’s voice channels'));
      return;
    }
    if (!svMuOk(s, SV.uid)) {
      toast(tr('Only some roles may play music here'));
      return;
    }
    if (r.one && [...SVV.pcs.values()].some(p => p.st && p.st.mu)) {
      toast(tr('Someone is already playing music here'));
      return;
    }
    muGo();
    return;
  }
  const p = CALL.p;
  if (!p.dc || p.dc.readyState !== 'open') {
    toast(tr('The other person is not connected yet'));
    return;
  }
  MU.wait = Date.now();
  rpSend(p, { t: 'muq' });
  toast(tr('Asking for permission…'));
}
function muGo() {
  if (!muTrack()) {
    toast(tr('Play something first'));
    return;
  }
  if (ctx.state === 'suspended') ctx.resume();
  MU.on = true;
  MU.wait = 0;
  muGain();
  mePush();
  toast(tr('Music is on: everyone here hears it'));
}
function muStop() {
  if (!MU.on) return;
  MU.on = false;
  muGain();
  mePush();
}
function muMsg(p, m) {
  if (m.t === 'muq') {
    if (p !== CALL.p) return;
    if (MUO.auto) {
      rpSend(p, { t: 'mua', ok: 1 });
      return;
    }
    muAsk(p);
  } else if (m.t === 'mua') {
    if (p !== CALL.p || !MU.wait || Date.now() - MU.wait > 65000) return;
    if (m.ok) muGo();
    else {
      MU.wait = 0;
      toast(trf('{a} did not allow music', { a: muName(p) || tr('The other person') }));
    }
  }
}
vxDlg('muqd', 'Music in the call', '');
function muAsk(p) {
  const B = $('muqdb');
  B.innerHTML = `<p>${esc(trf('{a} wants to play music in the call.', { a: muName(p) || tr('The other person') }))}</p><div class="set-actions"><button class="cancel" data-mq="0">${esc(tr('Not now'))}</button><button class="cancel" data-mq="2">${esc(tr('Always allow'))}</button><button data-mq="1">${esc(tr('Allow'))}</button></div>`;
  B.onclick = e => {
    const b = e.target.closest('[data-mq]');
    if (!b) return;
    const k = +b.dataset.mq;
    clearTimeout(MU.qt);
    if (k === 2) {
      MUO.auto = true;
      muSave();
    }
    rpSend(p, { t: 'mua', ok: k ? 1 : 0 });
    vxHide('muqd');
  };
  showAnim($('muqd'));
  clearTimeout(MU.qt);
  MU.qt = setTimeout(() => {
    if (!$('muqd').hidden) {
      rpSend(p, { t: 'mua', ok: 0 });
      vxHide('muqd');
    }
  }, 45000);
}
/* что слышат другие: своя громкость, предел сервера, тише, пока кто-то говорит */
setInterval(() => {
  const now = Date.now();
  if (ME.mic && ME.mic.enabled && ME.lv > 6) MU.lastSpk = now;
  const spk = now - MU.lastSpk < 800;
  for (const p of ME.peers.values()) {
    const mu = !!(p.st && p.st.mu);
    if (mu && !p._mu) {
      p._mu = 1;
      const n = muName(p);
      if (n) toast(trf('{a} is playing music', { a: n }));
    } else if (!mu) p._mu = 0;
    if (!p.sa || !mu) continue;
    const id = String(p.id),
      sv = id.startsWith('s:') && SVV.ch ? svMuR(SVV.sid) : null;
    let v = MU.mute ? 0 : MUO.vol / 100;
    if (sv) {
      if (!svMuOk(SVV.sid, id.slice(2))) v = 0;
      v *= Math.max(0, Math.min(100, +sv.cap || 80)) / 100;
      if (sv.duck && spk) v *= 0.3;
    } else if (MUO.duck && spk) v *= 0.3;
    v = Math.max(0, Math.min(1, (v * p.vol) / 100));
    if (Math.abs(p.sa.volume - v) > 0.01) p.sa.volume = v;
  }
}, 150);
setInterval(() => {
  if (!MU.on) return;
  if (ME.scr && ME.scr.getAudioTracks().length) {
    muStop();
    return;
  }
  if (SVV.ch && !CALL.p && !svMuOk(SVV.sid, SV.uid)) {
    muStop();
    toast(tr('Music stopped: the server’s rules changed'));
  }
}, 2000);
/* кнопка с нотой: в звонке и голосовом канале */
function muMenu(b, extra) {
  const r = b.getBoundingClientRect(),
    L = [MU.on ? { ic: 'x', l: tr('Stop my music'), f: muStop } : { ic: 'play', l: tr('Play my music here'), f: muStart }];
  if (extra) L.push(...extra);
  L.push(
    {
      ic: MU.mute ? 'vol' : 'mute',
      l: tr(MU.mute ? 'Unmute others’ music for me' : 'Mute others’ music for me'),
      f: () => {
        MU.mute = !MU.mute;
      }
    },
    { sep: 1 },
    { ic: 'note', l: tr('Music settings') + '…', f: () => voOpen() }
  );
  showMenu(r.left, r.top, L);
}
callDraw = (f =>
  function () {
    const r = f.apply(this, arguments);
    if ($('clpad') && !$('clmu')) $('clpad').insertAdjacentHTML('afterend', clB('clmu', 'note', 'Music'));
    const b = $('clmu');
    if (b) b.classList.toggle('act', MU.on);
    return r;
  })(callDraw);
$('clbtns').addEventListener('click', e => {
  const b = e.target.closest('#clmu');
  if (b) muMenu(b);
});
/* подробные настройки: свои — в голосе, сервера — в настройках сервера */
voDraw = (f =>
  async function () {
    const r = await f.apply(this, arguments);
    const B = $('vodb');
    if (!B || $('muh')) return r;
    B.insertAdjacentHTML(
      'beforeend',
      `<h4 id="muh">${esc(tr('Music in calls'))}</h4><div class="adcg">${vxSw('muauto', MUO.auto, 'Let people play music without asking')}${vxSw('muduck', MUO.duck, 'Make music quieter while someone talks')}</div>${vxRg('muvol', 'Volume of others’ music', 0, 100, 5, MUO.vol)}${vxRg('musend', 'Volume of my music', 10, 150, 5, MUO.send)}<p class="hint">${esc(tr('Music quality'))}</p><div class="rb wrap">${[
        ['n', 'Standard'],
        ['hi', 'High'],
        ['max', 'Maximum']
      ]
        .map(([k, n]) => `<button class="tg${MUO.q === k ? ' on' : ''}" data-muq="${k}">${esc(tr(n))}</button>`)
        .join('')}</div>`
    );
    muVals();
    return r;
  })(voDraw);
function muVals() {
  if ($('muvolv')) $('muvolv').textContent = MUO.vol + '%';
  if ($('musendv')) $('musendv').textContent = MUO.send + '%';
}
$('vodb').addEventListener('click', e => {
  const b = e.target.closest('#muauto,#muduck,[data-muq]');
  if (!b) return;
  if (b.id === 'muauto') MUO.auto = !MUO.auto;
  else if (b.id === 'muduck') MUO.duck = !MUO.duck;
  else {
    MUO.q = b.dataset.muq;
    muBit();
  }
  muSave();
  voDraw();
});
$('vodb').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'muvol') MUO.vol = +t.value;
  else if (t.id === 'musend') {
    MUO.send = +t.value;
    muGain();
  } else return;
  muSave();
  muVals();
});
function muSvDraw() {
  const B = $('svsb'),
    h = B && [...B.querySelectorAll('h4')].find(x => x.nextElementSibling && x.nextElementSibling.id === 'ssb');
  if (!h || $('smuh')) return;
  const r = svMuR(SV.sid);
  h.insertAdjacentHTML(
    'beforebegin',
    `<h4 id="smuh">${esc(tr('Music in voice channels'))}</h4><p class="hint">${esc(tr('Who may play music'))}</p><div class="rb wrap">${[
      ['all', 'Everyone'],
      ['role', 'Roles with permission'],
      ['off', 'No one']
    ]
      .map(([k, n]) => `<button class="tg${r.w === k ? ' on' : ''}" data-smu="${k}">${esc(tr(n))}</button>`)
      .join(
        ''
      )}</div><div class="adcg">${vxSw('smuone', r.one, 'Only one person plays music at a time')}${vxSw('smuduck', r.duck, 'Make music quieter while someone talks')}</div>${vxRg('smucap', 'Loudest music for listeners', 10, 100, 5, r.cap)}`
  );
  $('smucapv').textContent = r.cap + '%';
}
$('svsb').addEventListener('click', e => {
  const b = e.target.closest('[data-smu],#smuone,#smuduck');
  if (!b || !svCan('adm')) return;
  const r = svMuR(SV.sid);
  if (b.dataset.smu) r.w = b.dataset.smu;
  else if (b.id === 'smuone') r.one = !r.one;
  else r.duck = !r.duck;
  svUpd({ mu: r });
});
$('svsb').addEventListener('input', e => {
  if (e.target.id === 'smucap') $('smucapv').textContent = e.target.value + '%';
});
$('svsb').addEventListener('change', e => {
  if (e.target.id === 'smucap' && svCan('adm')) {
    const r = svMuR(SV.sid);
    r.cap = +e.target.value;
    svUpd({ mu: r });
  }
});
/* #платные публичные серверы. Сервер по приглашению бесплатный; за показ в каталоге владелец платит раз в месяц или навсегда. Оплата через страницу поддержки с кодом в комментарии; воркер находит её и делает сервер публичным (никому другому база не даст). Пожертвования — на украшения и поддержку */
const PUBP = { m: [179, 2], f: [449, 5] };
const pubPrice = k => {
  const [r, u] = PUBP[k];
  return trf(k === 'm' ? '{p} a month' : '{p} forever', { p: shRub(r) + ' ₽ (≈ $' + u + ')' });
};
const svTagsOf = d => (Array.isArray(d && d.tags) ? d.tags : []).filter(t => typeof t === 'string' && t).slice(0, 3);
const svTagOk = t =>
  String(t || '')
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/[^\p{L}\p{N}_-]+/gu, '')
    .slice(0, 20);
vxDlg('svpubd', 'Publish the server', '');
let SVPUB = { tags: [], plan: 'm', code: '', sid: '' };
/* публикация сервера в каталоге */
function svPubOpen(edit) {
  const d = svD();
  if (!d || !svOwn()) return;
  SVPUB = {
    tags: svTagsOf(d),
    plan: SVPUB.sid === SV.sid ? SVPUB.plan : 'm',
    code: SVPUB.sid === SV.sid ? SVPUB.code : '',
    sid: SV.sid,
    edit: !!edit
  };
  svPubDraw();
  showAnim($('svpubd'));
}
/* Публикация сервера в каталоге. Все шаги по порядку */
function svPubDraw() {
  svPubDrawMain();
  /* каталог бесплатный: без цен и планов */
  svPubFree();
}
/* основа: публикация сервера в каталоге */
function svPubDrawMain() {
  const d = svD(),
    B = $('svpubdb');
  if (!d) return;
  const head = `<label class="fld"><span>${esc(tr('About the server'))}</span><textarea id="spds" class="num txt" rows="3" maxlength="300" placeholder="${esc(tr('What is this server about? Who is it for?'))}">${esc(d.ds || '')}</textarea></label>
  <div class="fld"><span>${esc(tr('Tags (up to 3)'))}</span><div class="sptags">${SVPUB.tags.map((t, i) => `<button class="chip" data-spx="${i}">#${esc(t)} ×</button>`).join('')}${SVPUB.tags.length < 3 ? `<input id="sptag" class="num txt" maxlength="20" placeholder="${esc(tr('music, games, art…'))}">` : ''}</div></div>`;
  if (SVPUB.edit) {
    B.innerHTML = head + `<div class="set-actions"><button id="spsave">${esc(tr('Save'))}</button></div>`;
    return;
  }
  B.innerHTML =
    head +
    (SVPUB.code
      ? `<div class="sppay"><p>${esc(tr('Your payment code:'))}</p><div class="rb"><b class="spcode">${esc(SVPUB.code)}</b><button class="tg" id="spcopy">${esc(tr('Copy'))}</button></div><p class="hint">${esc(tr('Write this code in the comment of the payment. The server appears in the catalog a minute or two after the payment.'))}</p><div class="set-actions"><a class="btn" id="spgo" href="${esc((SHOP.c && SHOP.c.pay) || SHDEF.pay)}" target="_blank" rel="noopener">${esc(trf('Pay {p}', { p: pubPrice(SVPUB.plan) }))}</a></div></div>`
      : `<div class="spplans">${['m', 'f'].map(k => `<button class="tg${SVPUB.plan === k ? ' on' : ''}" data-spp="${k}"><b>${esc(tr(k === 'm' ? 'Monthly' : 'Once'))}</b><small>${esc(pubPrice(k))}</small></button>`).join('')}</div><p class="hint sphint">${esc(tr('The fee keeps the search free of bots and spam.'))}</p><div class="set-actions"><button id="sppay">${esc(tr('Go to payment'))}</button></div>`);
}
async function svPubSave() {
  const d = svD(),
    ds = ($('spds').value || '').trim().slice(0, 300),
    tags = SVPUB.tags.slice(0, 3),
    o = {};
  if (ds !== (d.ds || '')) o.ds = ds;
  if (JSON.stringify(tags) !== JSON.stringify(svTagsOf(d))) o.tags = tags;
  if (Object.keys(o).length) await svUpd(o);
  return ds;
}
function svPubTag() {
  const i = $('sptag');
  if (!i) return;
  const t = svTagOk(i.value);
  i.value = '';
  if (t && !SVPUB.tags.includes(t) && SVPUB.tags.length < 3) {
    SVPUB.tags.push(t);
    svPubDraw();
    const n = $('sptag');
    if (n) n.focus();
  }
}
$('svpubdb').addEventListener('keydown', e => {
  if (e.target.id === 'sptag' && (e.key === 'Enter' || e.key === ',' || e.key === ' ')) {
    e.preventDefault();
    svPubTag();
  }
});
$('svpubdb').addEventListener('focusout', e => {
  if (e.target.id === 'sptag' && e.target.value.trim()) svPubTag();
});
$('svpubdb').addEventListener('click', async e => {
  const b = e.target.closest('button,a');
  if (!b) return;
  if (b.dataset.spx != null) {
    SVPUB.tags.splice(+b.dataset.spx, 1);
    svPubDraw();
  } else if (b.dataset.spp) {
    SVPUB.plan = b.dataset.spp;
    svPubDraw();
  } else if (b.id === 'spcopy') {
    navigator.clipboard
      ? navigator.clipboard
          .writeText(SVPUB.code)
          .then(() => toast(tr('Copied')))
          .catch(() => toast(SVPUB.code))
      : toast(SVPUB.code);
  } else if (b.id === 'spsave') {
    svPubTag();
    await svPubSave();
    vxHide('svpubd');
  } else if (b.id === 'sppay') {
    svPubTag();
    const ds = await svPubSave();
    if (!ds) {
      toast(tr('Write a few words “About the server” first'));
      return;
    }
    b.disabled = true;
    try {
      const w = ((window.VX_AUTH || {}).worker || '').replace(/\/$/, ''),
        r = await fetch(w + '/svpay', {
          method: 'POST',
          headers: { authorization: 'Bearer ' + (await wkTok()), 'content-type': 'application/json' },
          body: JSON.stringify({ sid: SV.sid })
        }),
        j = await r.json().catch(() => ({}));
      if (r.ok && j.code) {
        SVPUB.code = j.code;
        svPubDraw();
      } else
        toast(
          tr(
            j.e === 'off'
              ? 'Paid publishing isn’t set up yet. Try again later.'
              : j.e === 'often'
                ? 'Too many tries. Wait a little.'
                : j.e === 'ds'
                  ? 'Write a few words “About the server” first'
                  : 'Something went wrong. Try again later.'
          )
        );
    } catch (x) {
      toast(tr('Couldn’t reach the server. Check the internet and try again.'));
    }
    b.disabled = false;
  }
});
/* как только воркер сделал сервер публичным, окно об этом говорит */
setInterval(() => {
  if ($('svpubd').hidden || !SVPUB.code || SVPUB.sid !== SV.sid) return;
  const d = svD();
  if (d && d.pub) {
    SVPUB.code = '';
    vxHide('svpubd');
    toast(tr('Paid. The server is in the public catalog now.'));
    if (!$('svs').hidden) svSetDraw();
  }
}, 1500);
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#sspubgo,#sspubx,#sspubed');
    if (!b) return;
    e.stopPropagation();
    if (b.id === 'sspubgo') svPubOpen();
    else if (b.id === 'sspubed') svPubOpen(true);
    else ask('Hide the server from the catalog?', () => svUpd({ pub: false }), 'Hide');
  },
  true
);
$('svcatb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-svt]');
    if (!b) return;
    e.stopPropagation();
    const i = $('svcq');
    i.value = '#' + b.dataset.svt;
    i.dispatchEvent(new Event('input', { bubbles: true }));
  },
  true
);
