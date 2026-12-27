/* ─── Всё о человеке в консоли и письма забаненным ─── */
/* ================= #Всё о человеке: консоль собирает из облака то, что основателю можно видеть ================= */
/* Личных чатов, почты и паролей здесь нет: чаты видят только двое собеседников, почту и пароль хранит Google */
ADC.inf = {};
ADC.dr = { t: '', L: [] }; // начатое письмо: текст и картинки
/* собрать сведения. Что не загрузилось, просто не показывается */
async function adcInfLoad(uid) {
  const D = FB.db,
    many = (c, f, n) =>
      D.collection(c)
        .where(f, '==', uid)
        .limit(n)
        .get()
        .then(q => q.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (+y.at || 0) - (+x.at || 0))),
    one = c =>
      D.collection(c)
        .doc(uid)
        .get()
        .then(d => (d.exists ? d.data() : {})),
    J = {
      pres: one('pres'),
      lb: one('lb'),
      ord: many('orders', 'uid', 50),
      about: many('reports', 'from', 50),
      sent: many('reports', 'by', 50),
      sv: many('sv', 'own', 20),
      idea: many('ideas', 'uid', 50),
      like: many('likes', 'uid', 300),
      fol: many('follows', 'uid', 300),
      ban: banCol(uid)
        .orderBy('at')
        .limit(50)
        .get()
        .then(q => q.docs.map(d => ({ id: d.id, ...d.data() })))
    },
    o = {};
  await Promise.all(
    Object.entries(J).map(async ([k, p]) => {
      try {
        o[k] = await p;
      } catch (e) {
        o[k] = null;
      }
    })
  );
  const by = (ADC.mod[uid] || {}).by;
  if (by) o.by = await userGet(by);
  ADC.inf[uid] = o;
  if (ADC.uid === uid) adcInfDraw();
}
adcPick = (f =>
  function (uid) {
    ADC.dr = { t: '', L: [] };
    delete ADC.inf[uid];
    const r = f.apply(this, arguments);
    Promise.resolve(r).then(() => {
      if (ADC.uid === uid) adcInfLoad(uid);
    });
    return r;
  })(adcPick);
const adcRow = (n, v) => `<div class="adcr st"><span><small>${esc(tr(n))}</small><b>${v}</b></span></div>`,
  adcDay = t => esc(new Date(+t || 0).toLocaleString(cfg.lang, { dateStyle: 'medium', timeStyle: 'short' })),
  adcLine = (b, s) => `<div class="adcr st"><span><b>${b}</b>${s ? `<small>${s}</small>` : ''}</span></div>`;
/* любое поле профиля строкой: картинку заменяет её размер */
function adcRaw(o) {
  return Object.keys(o || {})
    .sort()
    .map(k => {
      const v = o[k];
      let s = typeof v === 'string' ? v : JSON.stringify(v && v.toMillis ? new Date(v.toMillis()) : v) || '';
      if (/^data:/.test(s)) s = tr('Picture') + ', ' + kb(s.length);
      return adcLine(esc(k), esc(s.length > 300 ? s.slice(0, 300) + '…' : s));
    });
}
/* когда был в сети: точная дата добавляется, только если в словах нет времени («был(а) на этой неделе») */
function adcSeen(p) {
  const s = prTxt(p),
    at = Math.floor((p && +p.at) || 0),
    t = new Date(at).toLocaleTimeString(cfg.lang, { hour: '2-digit', minute: '2-digit' });
  return esc(s) + (at && Date.now() - at > 3600000 && !s.includes(t) ? ' · ' + adcDay(at) : '');
}
/* рисует сведения и письма в карточке, не трогая остальное */
function adcInfDraw() {
  const x = adcUser(),
    B = $('adcinf');
  if (!x || !B) return;
  const i = ADC.inf[x.uid],
    m = ADC.mod[x.uid] || {},
    d = x.d || {};
  if (!i) {
    B.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
    return;
  }
  const lb = i.lb || {},
    H = L => L.slice(0, 1)[0],
    R = [
      adcRow('Last seen', adcSeen(i.pres)),
      adcRow('ID', esc(x.uid)),
      ...(d.genre ? [adcRow('Favorite genre', esc(d.genre))] : []),
      ...(d.fl ? [adcRow('Favorite languages', esc(langName(d.fl)))] : []),
      ...(lb.lt ? [adcRow('Listening time', esc(lbT(+lb.lt)) + (lb[lbMon()] ? ` · ${esc(tr('This month'))}: ${esc(lbT(+lb[lbMon()]))}` : ''))] : []),
      ...(i.fol && H(i.fol) ? [adcRow('Following', i.fol.length + (i.fol.length > 299 ? '+' : ''))] : []),
      ...(i.like && H(i.like) ? [adcRow('Likes given', i.like.length + (i.like.length > 299 ? '+' : ''))] : []),
      ...(m.at ? [adcRow('Marks', `${adcDay(m.at)}${i.by ? ' · @' + esc(i.by.handle || '') : ''}`)] : [])
    ],
    rep = r => adcLine(esc(r.reason || r.title || tr('Reports')), [adcDay(r.at), r.text ? '«' + esc(r.text) + '»' : ''].filter(Boolean).join(' · ')),
    F = (k, n, L, f) => (L && L.length ? vxFold('adc-' + k, tr(n), L.map(f)) : '');
  B.innerHTML =
    vxFold('adc-all', tr('Everything about this person'), R, true, true) +
    F('about', 'Reports about them', i.about, rep) +
    F('sent', 'Reports they sent', i.sent, rep) +
    F('ord', 'Orders', i.ord, o =>
      adcLine(
        esc(o.id) + ' · ' + esc(tr(TIERN[o.tier] || '')),
        adcDay(o.at) + ' · ' + esc(tr({ new: 'New', ok: 'Given', no: 'Declined' }[o.st] || ''))
      )
    ) +
    F('sv', 'Own servers', i.sv, s => adcLine(esc(s.n || '?'), adcDay(s.at))) +
    F('idea', 'Ideas', i.idea, s => adcLine(esc(s.text || ''), adcDay(s.at))) +
    vxFold('adc-raw', tr('All profile fields'), [...adcRaw(d), ...adcRaw(m)]);
  adcBanDraw();
}

/* ================= #Письма забаненным: за что и почему, со скриншотами. Видят только сам человек и администрация ================= */
const banCol = u => FB.db.collection('bans').doc(u).collection('m');
const banMsg = (x, del) =>
  `<div class="bnm">${x.text ? `<p>${esc(x.text)}</p>` : ''}${/^data:image\/[a-z]+;base64,/.test(x.img || '') ? `<img src="${esc(x.img)}" alt="" data-bnv>` : ''}<small>${adcDay(x.at)}</small>${del ? `<button class="g" data-bnd="${esc(x.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button>` : ''}</div>`;
/* письма в карточке: появляются, если человек забанен и правила базы их разрешают */
function adcBanDraw() {
  const B = $('adban'),
    x = adcUser(),
    i = x && ADC.inf[x.uid];
  if (!B || !i) return;
  if (!i.ban || !((ADC.mod[x.uid] || {}).ban || i.ban.length)) {
    B.innerHTML = '';
    return;
  }
  B.innerHTML = `<h4>${esc(tr('Explain the ban'))}</h4><div class="adcg bnw">${i.ban.map(q => banMsg(q, true)).join('')}<textarea id="bnt" rows="2" maxlength="1000" placeholder="${esc(tr('What for and why? This person will see it'))}">${esc(ADC.dr.t)}</textarea><div class="bnp">${ADC.dr.L.map((s, n) => `<button data-bnx="${n}" aria-label="${esc(tr('Remove'))}"><img src="${s}" alt="">${ico('x')}</button>`).join('')}</div><div class="rb wrap"><button class="tg" id="bnadd">${ico('image')} ${esc(tr('Add a screenshot'))}</button><button class="tg on" id="bngo">${ico('send')} ${esc(tr('Send'))}</button></div></div>`;
}
/* добавить скриншоты к письму: кнопкой, вставкой (Ctrl+V) или перетаскиванием */
async function banPics(fs) {
  const uid = ADC.uid;
  for (const f of [...fs].filter(f => /^image\//.test(f.type))) {
    if (ADC.dr.L.length >= 6) break;
    const s = await imgShrink(f, 1600, 560000);
    if (ADC.uid !== uid) return;
    if (s) ADC.dr.L.push(s);
    else toast(tr('Couldn’t open this picture'));
  }
  adcBanDraw();
}
/* отправить: первая картинка идёт вместе с текстом, остальные отдельными записями */
async function banSend() {
  const uid = ADC.uid,
    text = ADC.dr.t.trim().slice(0, 1000),
    P = [...ADC.dr.L];
  if (!text && !P.length) return;
  const t0 = Date.now(),
    n = Math.max(1, P.length);
  let k = 0; // при повторной попытке отправка продолжается с этого места
  await adcRun(async () => {
    for (; k < n; k++) {
      const o = { by: myUid(), at: t0 + k, text: k ? '' : text, img: P[k] || '' },
        r = await banCol(uid).add(o);
      ADC.inf[uid].ban.push({ id: r.id, ...o });
      ADC.dr.t = '';
      ADC.dr.L.shift();
    }
  }, 'Message sent');
}
document.body.insertAdjacentHTML('beforeend', '<input type="file" id="bnf" accept="image/*" multiple hidden>');
$('bnf').onchange = e => {
  const L = [...e.target.files];
  e.target.value = '';
  banPics(L);
};
$('adcl').addEventListener('input', e => {
  if (e.target.id === 'bnt') ADC.dr.t = e.target.value;
});
$('adcl').addEventListener('paste', e => {
  const L = [...((e.clipboardData || {}).files || [])];
  if (e.target.id !== 'bnt' || !L.length) return;
  e.preventDefault();
  banPics(L);
});
$('adcl').addEventListener('dragover', e => {
  if (e.target.closest('.bnw')) e.preventDefault();
});
$('adcl').addEventListener('drop', e => {
  if (!e.target.closest('.bnw')) return;
  e.preventDefault();
  e.stopPropagation();
  banPics(e.dataTransfer.files);
});
$('adcl').addEventListener('click', e => {
  const g = s => e.target.closest(s);
  let b;
  if (g('#bnadd')) $('bnf').click();
  else if (g('#bngo')) banSend();
  else if ((b = g('[data-bnx]'))) {
    ADC.dr.L.splice(+b.dataset.bnx, 1);
    adcBanDraw();
  } else if ((b = g('[data-bnd]'))) {
    const id = b.dataset.bnd,
      uid = ADC.uid;
    ask(
      'Delete this message?',
      () =>
        adcRun(async () => {
          await banCol(uid).doc(id).delete();
          ADC.inf[uid].ban = ADC.inf[uid].ban.filter(q => q.id !== id);
        }, 'Deleted'),
      'Delete',
      true
    );
  }
});
/* скриншот на весь экран */
document.addEventListener('click', e => {
  const i = e.target.closest && e.target.closest('[data-bnv]');
  if (!i) return;
  const v = document.createElement('div');
  v.className = 'imgv bnbig';
  v.innerHTML = `<img src="${i.src}" alt="">`;
  v.onclick = () => v.remove();
  document.body.appendChild(v);
});

/* #забаненный человек: кнопка «Подробнее» на красной полосе открывает письма. Новое письмо открывается само один раз */
vxDlg('bnd', 'Why you were banned', '', true);
const BNL = { u: '', un: null, L: [] };
function banWatch(on) {
  const u = on ? myUid() : '';
  if (u !== BNL.u) {
    if (BNL.un) BNL.un();
    BNL.un = null;
    BNL.u = u;
    BNL.L = [];
    if (u)
      BNL.un = banCol(u)
        .orderBy('at')
        .limit(50)
        .onSnapshot(
          q => {
            BNL.L = q.docs.map(d => ({ id: d.id, ...d.data() }));
            const last = BNL.L.length ? +BNL.L[BNL.L.length - 1].at : 0;
            banBtn();
            if (!$('bnd').hidden) banShow();
            else if (last > libR('voxelify-bnseen', 0)) banShow();
            if (last) libW('voxelify-bnseen', last);
          },
          () => {}
        );
  }
  banBtn();
}
function banBtn() {
  const b = $('banbar');
  if (!b) return;
  const has = b.querySelector('button');
  if (!BNL.L.length) {
    if (has) has.remove();
  } else if (!has) {
    b.insertAdjacentHTML('beforeend', `<button class="tg">${esc(tr('Details'))}</button>`);
    b.lastElementChild.onclick = banShow;
  }
}
function banShow() {
  const r = myMod().reason;
  $('bndb').innerHTML = (r ? `<p class="bnr">${esc(r)}</p>` : '') + BNL.L.map(x => banMsg(x)).join('');
  if ($('bnd').hidden) showAnim($('bnd'));
}
