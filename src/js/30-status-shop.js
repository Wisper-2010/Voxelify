/* ─── Статусы VIP, Premium, Legend и магазин ─── */
/* ================= #Простые фоны, статусы VIP, Premium и Legend, магазин ================= */
/* #простые фоны: старый лёгкий вариант сцены, 30 кадров в секунду */
{
  const seg = document.querySelector('.seg[data-k="bgtpl"]'),
    fld = seg && seg.closest('.fld');
  if (fld) {
    fld.insertAdjacentHTML(
      'afterend',
      `<div class="fld" id="bgsfld"><span>${esc(tr('Simple backgrounds'))}</span><div class="seg" id="bgsseg">${BGT.filter(vxsHas)
        .map(k => `<button data-v="${k}">${esc((seg.querySelector(`[data-v="${k}"]`) || {}).textContent || k)}</button>`)
        .join('')}</div><small class="hint">${esc(tr('Lighter versions for weak devices and battery'))}</small></div>`
    );
    fld.querySelector('span').textContent = tr('Detailed backgrounds');
  }
}
function bgsSync() {
  const s = $('bgsseg');
  if (!s) return;
  const on = !!cfg.bgs && vxsHas(cfg.bgtpl);
  s.querySelectorAll('button').forEach(b => b.classList.toggle('on', on && b.dataset.v === cfg.bgtpl));
  document.querySelectorAll('.seg[data-k="bgtpl"] button').forEach(b => {
    if (on && b.dataset.v === cfg.bgtpl) b.classList.remove('on');
  });
}
$('bgsseg').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  cfg.bgtpl = b.dataset.v;
  cfg.bgs = true;
  restyle();
  bgsSync();
};
document.querySelector('.seg[data-k="bgtpl"]').addEventListener(
  'click',
  () => {
    cfg.bgs = false;
  },
  true
);
const syncLook48 = syncLook;
syncLook = function () {
  syncLook48();
  bgsSync();
};
bgsSync();
const eggBg48 = eggBg;
eggBg = function () {
  const k = eggBg48();
  return k && cfg.bgs && EGGHOT[k] ? '' : k;
};

/* #статусы: VIP < Premium < Legend; vipTo — до какого времени (0 — навсегда) */
const TIERS = ['vip', 'prem', 'leg'],
  TIERN = { vip: 'VIP', prem: 'Premium', leg: 'Legend' };
const tierOf = m => (m && TIERS.includes(m.vip) && (!+m.vipTo || +m.vipTo > Date.now()) ? m.vip : '');
const tierRank = m => TIERS.indexOf(tierOf(m)) + 1,
  myRank = () => (isFounder() ? 3 : tierRank(myMod()));
VIPS.push(['leg', 'Legend']);
ROLEN.leg = 'Legend';
IC.r_leg = hexB(
  'le',
  '#ffe6a8',
  '#ff3df0',
  hxF('M12 4.500l1.800 4.300 4.700.3-3.600 3 1.200 4.600L12 14.200 7.900 16.700l1.200-4.600-3.600-3 4.700-.3z').replace(
    /(\.\d)00/g,
    '$1'
  )
);
{
  const c = { ...SPB };
  for (const k of Object.keys(SPB)) delete SPB[k];
  for (const k of Object.keys(c)) {
    if (k === 'r_vip') SPB.r_leg = ['r_leg', 'Legend'];
    SPB[k] = c[k];
  }
}
const spHas48 = spHas;
spHas = (m, k) => (['r_vip', 'r_prem', 'r_leg'].includes(k) ? tierOf(m) === k.slice(2) : spHas48(m, k));
vipOn = m => !!tierOf(m);
FRAMES.leg = ['Legend', 'leg'];
unlocked = (f =>
  function (kind, k) {
    const R = { vip: 1, prem: 2, leg: 3 };
    if (kind === 'frm' && R[k]) return myRank() >= R[k] || giftHas(myGifts(), 'frm', k);
    if (kind === 'stk' && R[String(k).replace(/st$/, '')] && /st$/.test(k))
      return myRank() >= R[k.slice(0, -2)] || giftHas(myGifts(), 'stk', k);
    return f(kind, k);
  })(unlocked);
Object.assign(STKR, {
  vipst: S48(
    '<defs><linearGradient id="tsv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs><path d="M6 16l9 8 9-15 9 15 9-8-4 22H10z" fill="url(#tsv)" stroke="#7a4a00" stroke-width="2" stroke-linejoin="round"/><text x="24" y="35" font-size="9" font-weight="900" text-anchor="middle" fill="#5a3300" font-family="system-ui">VIP</text>'
  ),
  premst: S48(
    '<defs><linearGradient id="tsp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".45" stop-color="#c026d3"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><path d="M14 6h20l10 12-20 25L4 18z" fill="url(#tsp)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M4 18h40M14 6l10 37 10-37M14 6l-4 12M34 6l4 12" fill="none" stroke="#ffffffaa" stroke-width="1.4"/>'
  ),
  legst: S48(
    '<defs><radialGradient id="tsl" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#ffe6a8"/><stop offset=".7" stop-color="#ff3df0"/><stop offset="1" stop-color="#3b0a80"/></radialGradient></defs><circle cx="24" cy="24" r="20" fill="url(#tsl)"/><path d="M24 7l4.200 10.300 11.100.8-8.500 7.200 2.700 10.800L24 30.200l-9.500 5.900 2.700-10.800-8.500-7.200 11.100-.8z" fill="#fff" stroke="#7a1fa0" stroke-width="1.5" stroke-linejoin="round"/>'.replace(
      /(\.\d)00/g,
      '$1'
    )
  )
});
/* собственные живые фоны, как у основателя */
const TBG = { vip: 'VIP shine', prem: 'Premium aurora', leg: 'Legend galaxy' };
function tierBgSync() {
  const r = myRank();
  TIERS.forEach((k, i) => {
    if (r > i || giftHas(myGifts(), 'bg', k)) CBK[k] = TBG[k];
    else delete CBK[k];
  });
  if (cfg.bgtpl === 'custom' && TIERS.includes(CB.k) && !CBK[CB.k]) {
    CB.k = 'grad';
    bgRender();
  }
}
const cbDraw48 = cbDraw;
cbDraw = function (x, W, H, t, s, st) {
  if (!TIERS.includes(s.k)) return cbDraw48(x, W, H, t, s, st);
  const m = Math.min(W, H),
    R = i => {
      const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
  if (s.k === 'vip') {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a1000');
    g.addColorStop(1, '#3d2600');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const px = R(i) * W,
        py = ((R(i + 50) * H + t * (20 + R(i + 9) * 50)) % (H + 40)) - 20,
        a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)),
        r = 1 + R(i + 3) * 2.5;
      x.fillStyle = `rgba(255,${(200 + R(i) * 50) | 0},90,${a})`;
      x.beginPath();
      x.moveTo(px, py - r * 3);
      x.lineTo(px + r, py);
      x.lineTo(px, py + r * 3);
      x.lineTo(px - r, py);
      x.fill();
    }
    const s2 = x.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, m * 0.7);
    s2.addColorStop(0, 'rgba(255,200,60,.25)');
    s2.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = s2;
    x.fillRect(0, 0, W, H);
  } else if (s.k === 'prem') {
    x.fillStyle = '#0b0320';
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 4; j++) {
      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const px = (i / 40) * W,
          py = H * (0.3 + j * 0.12) + Math.sin(i * 0.35 + t * 0.7 + j * 1.7) * m * 0.08 + Math.sin(i * 0.13 - t * 0.4) * m * 0.05;
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.lineTo(W, 0);
      x.lineTo(0, 0);
      x.closePath();
      const g = x.createLinearGradient(0, 0, 0, H * 0.8);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, ['rgba(192,38,211,.22)', 'rgba(34,211,238,.18)', 'rgba(255,233,168,.12)', 'rgba(124,58,237,.2)'][j]);
      x.fillStyle = g;
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 14; i++) {
      const px = R(i) * W,
        py = H * (0.55 + R(i + 7) * 0.4) - ((t * 12 * (1 + R(i))) % (H * 0.5)),
        z = m * (0.01 + R(i + 2) * 0.015);
      x.save();
      x.translate(px, py);
      x.rotate(t * (R(i) - 0.5));
      x.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * R(i + 4)})`;
      x.beginPath();
      x.moveTo(0, -z);
      x.lineTo(z * 0.8, 0);
      x.lineTo(0, z);
      x.lineTo(-z * 0.8, 0);
      x.fill();
      x.restore();
    }
  } else {
    x.fillStyle = '#04010f';
    x.fillRect(0, 0, W, H);
    const cx = W / 2,
      cy = H / 2;
    for (let i = 0; i < 260; i++) {
      const a = R(i) * Math.PI * 2 + t * (0.05 + R(i + 1) * 0.12) * (i % 2 ? 1 : -1),
        d = Math.pow(R(i + 5), 0.6) * m * 0.75,
        arm = Math.floor(R(i + 8) * 3) * 2.09 + d * 0.012;
      const px = cx + Math.cos(a + arm) * d,
        py = cy + Math.sin(a + arm) * d * 0.55,
        h = (280 + (d / m) * 160 + t * 20) % 360;
      x.fillStyle = `hsla(${h},100%,${65 + R(i) * 25}%,${0.35 + 0.6 * R(i + 2)})`;
      x.fillRect(px, py, 1 + R(i + 3) * 2.2, 1 + R(i + 3) * 2.2);
    }
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, m * 0.22);
    g.addColorStop(0, 'rgba(255,240,200,.85)');
    g.addColorStop(0.4, 'rgba(255,61,240,.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }
};
const cbPublish48 = cbPublish;
cbPublish = async function () {
  if (cbEd && TIERS.includes(cbEd.k)) {
    toast(tr('This background is only yours'));
    return;
  }
  return cbPublish48();
};
const giftSync48 = giftSync;
giftSync = function () {
  giftSync48();
  tierBgSync();
  const u = myUid(),
    t = tierOf(myMod());
  if (!u || !MODT[u]) return;
  const k = 'voxelify-tier:' + u,
    o = libR(k, '');
  if (t !== o) {
    libW(k, t);
    if (t && TIERS.indexOf(t) > TIERS.indexOf(o) && !isFounder())
      eggGlow(
        trf('Status “{name}” is yours!', { name: tr(TIERN[t]) }),
        tr('New frame, sticker and background are in your profile.')
      );
  }
};
setTimeout(tierBgSync, 0);
/* серверы: создавать могут Premium и Legend */
const svMax = () =>
  isFounder() || ['dev', 'hadm', 'adm'].includes(myStaff()) ? 50 : myRank() >= 3 ? 20 : myRank() >= 2 ? 5 : myRank() >= 1 ? 1 : 0;
/* можно ли этому человеку ещё один сервер: true, если нельзя */
function svMakeStop() {
  const own = SV.my.filter(s => svD(s) && svD(s).own === SV.uid).length,
    mx = svMax();
  if (!mx) {
    toast(tr('Creating servers comes with VIP, Premium and Legend. Look in the shop.'));
    shopOpen();
    return true;
  }
  if (own >= mx) {
    toast(trf('You can own up to {n} servers', { n: mx }));
    return true;
  }
  return false;
}

/* #магазин: владелец задаёт ссылку на оплату и цены, покупатель оставляет заказ с кодом, владелец выдаёт статус */
const PERKS = {
  vip: [
    'Gold VIP badge next to your name',
    'The “VIP crown” avatar frame',
    '3 gold frames, 2 covers and 3 stickers for the profile',
    'Create 1 server',
    'Server look: gradient banner, stars and snow, glowing name'
  ],
  prem: [
    'Everything from VIP',
    'Your own avatar frame from any picture',
    '3 crystal frames, 2 covers and 3 stickers more',
    'Create up to 5 servers',
    'Server look: banner picture, sparks and northern lights, gradient name, accent color',
    'Premium badge and the “Premium crystals” avatar frame'
  ],
  leg: [
    'Everything from Premium',
    '6 legendary frames, 2 covers and 3 stickers more',
    'Create up to 20 servers',
    'Server look: animated GIF banner, galaxy, rainbow name, glowing server icon',
    'Legend badge and the “Legend wings” avatar frame',
    'Our thanks: you keep Voxelify alive'
  ]
};
vxDlg('shd', 'Shop', '', true);
/* товары магазина */
var SHOP = { c: null, o: [] };
$('hublb').insertAdjacentHTML(
  'beforebegin',
  `<button id="hubsh">${ico('award')}${esc(tr('Shop'))}<small>${esc(tr('VIP, Premium, Legend'))}</small></button>`
);
$('hubsh').onclick = () => {
  hideAnim($('prof'));
  shopOpen();
};
/* цены из облака */
async function shopCfg() {
  try {
    if (!FB) await fbInit();
    const d = await FB.db.collection('cfg').doc('shop').get();
    SHOP.c = d.exists ? d.data() : {};
  } catch (e) {
    SHOP.c = SHOP.c || {};
  }
}
/* открыть магазин */
async function shopOpen() {
  showAnim($('shd'));
  $('shdb').innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  await shopCfg();
  shopDraw();
  if (ADM === 'owner') shopOrders();
}
/* магазин. Ниже дополнена 3 раза, все места: node tools/where.js shopDraw */
function shopDraw() {
  const c = SHOP.c || {},
    P = c.prices || {},
    m = myMod(),
    t = tierOf(m),
    R = tierRank(m);
  const card = k =>
    `<div class="shc ${k}"><div class="shh">${ico('r_' + k)}<b>${esc(tr(TIERN[k]))}</b><em>${esc(P[k] || '—')}</em></div><ul>${PERKS[k].map(p => `<li>${esc(tr(p))}</li>`).join('')}</ul>${t === k ? `<p class="hint">${esc(+m.vipTo ? trf('Yours until {d}', { d: new Date(+m.vipTo).toLocaleDateString(cfg.lang) }) : tr('Yours forever'))}</p>` : ''}<button class="${R > TIERS.indexOf(k) ? 'tg' : 'tgbig'}" data-buy="${k}"${!c.pay || !P[k] ? ' disabled' : ''}>${esc(tr(t === k ? 'Extend' : R > TIERS.indexOf(k) ? 'Included' : 'Buy'))}</button></div>`;
  $('shdb').innerHTML =
    `<p class="hint">${esc(tr(c.pay ? 'Pay by the link, write the code of the order in the payment comment, and press “I paid”. The status arrives after the check, usually within a day.' : 'Buying is not open yet.'))}</p><div class="shg">${TIERS.map(card).join('')}</div>${c.note ? `<p class="hint shn">${esc(c.note)}</p>` : ''}<div id="shbuy"></div>${ADM === 'owner' ? `<h4>${esc(tr('Shop settings'))}</h4><label class="fld"><span>${esc(tr('Payment link'))}</span><input id="shpay" class="num txt" maxlength="300" placeholder="https://boosty.to/…" value="${esc(c.pay || '')}"></label>${TIERS.map(k => `<label class="fld"><span>${esc(tr(TIERN[k]))}</span><input class="num txt" data-shp="${k}" maxlength="40" placeholder="${esc(tr('Price, for example 99 ₽ a month'))}" value="${esc(P[k] || '')}"></label>`).join('')}<label class="fld"><span>${esc(tr('Note for buyers'))}</span><input id="shnote" class="num txt" maxlength="300" value="${esc(c.note || '')}"></label><div class="set-actions"><button id="shsave">${esc(tr('Save'))}</button></div><h4>${esc(tr('Orders'))}</h4><div id="shord"><div class="tgwait"><span class="spin"></span></div></div>` : ''}`;
}
async function shopOrders() {
  try {
    const q = await FB.db.collection('orders').orderBy('at', 'desc').limit(60).get();
    SHOP.o = q.docs.map(d => ({ id: d.id, ...d.data() }));
    const U = {};
    await Promise.all([...new Set(SHOP.o.map(o => o.uid))].map(async u => (U[u] = (await userGet(u)) || {})));
    const B = $('shord');
    if (!B) return;
    const row = o =>
      `<div class="rprow shor ${esc(o.st)}"><span><b>${esc(o.id)} · ${esc(tr(TIERN[o.tier] || ''))}</b><small>${esc((U[o.uid].name || '?') + ' @' + (U[o.uid].handle || ''))} · ${hhmm(o.at)} · ${esc(tr({ new: 'New', ok: 'Given', no: 'Declined' }[o.st] || ''))}</small></span>${o.st === 'new' ? `<button class="tg on" data-oo="m" data-o="${esc(o.id)}">${esc(tr('Give for a month'))}</button><button class="tg" data-oo="f" data-o="${esc(o.id)}">${esc(tr('Forever'))}</button><button class="g" data-oo="x" data-o="${esc(o.id)}" aria-label="${esc(tr('Decline'))}">${ico('x')}</button>` : ''}</div>`;
    const N = SHOP.o.filter(o => o.st === 'new'),
      D = SHOP.o.filter(o => o.st !== 'new');
    B.innerHTML =
      (N.length ? vxFold('ordn', tr('New orders'), N.map(row), true) : '') +
        (D.length ? vxFold('ordd', tr('Finished orders'), D.map(row)) : '') || `<p class="hint">${esc(tr('No orders yet.'))}</p>`;
  } catch (e) {
    const B = $('shord');
    if (B) B.innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}
$('shdb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.buy) {
    if (!myUid()) {
      toast(tr('Sign in to buy'));
      return;
    }
    const k = b.dataset.buy,
      c = SHOP.c || {},
      code = 'VX-' + [...crypto.getRandomValues(new Uint8Array(6))].map(v => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v % 32]).join('');
    $('shbuy').innerHTML =
      `<div class="shby"><b>${esc(trf('Order {code}: {name}, {price}', { code, name: tr(TIERN[k]), price: (c.prices || {})[k] || '' }))}</b><ol><li>${esc(tr('Open the payment link and pay the price.'))}</li><li>${esc(trf('In the comment to the payment write: {text}', { text: code + ' @' + (prof.handle || '') }))}</li><li>${esc(tr('Come back and press “I paid”.'))}</li></ol><div class="rb wrap"><a class="tgbig" href="${esc(/^https:\/\//.test(c.pay || '') ? c.pay : '#')}" target="_blank" rel="noopener noreferrer">${esc(tr('Pay'))}</a><button class="tg" id="shcp">${esc(tr('Copy the code'))}</button><button class="tg on" id="shok" data-k="${k}" data-c="${code}">${esc(tr('I paid'))}</button></div></div>`;
    $('shbuy').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('shcp').onclick = () =>
      navigator.clipboard &&
      navigator.clipboard
        .writeText(code + ' @' + (prof.handle || ''))
        .then(() => toast(tr('Copied')))
        .catch(() => {});
  } else if (b.id === 'shok') {
    b.disabled = true;
    try {
      await FB.db.collection('orders').doc(b.dataset.c).set({ uid: myUid(), tier: b.dataset.k, at: Date.now(), st: 'new' });
      $('shbuy').innerHTML =
        `<p class="hint">${esc(tr('Thank you! The order is sent. The status arrives after the payment is checked.'))}</p>`;
    } catch (x) {
      b.disabled = false;
      toast(tr('Not allowed.'));
    }
  } else if (b.id === 'shsave') {
    const prices = {};
    document.querySelectorAll('[data-shp]').forEach(i => {
      const v = i.value.trim().slice(0, 40);
      if (v) prices[i.dataset.shp] = v;
    });
    const pay = $('shpay').value.trim();
    if (pay && !/^https:\/\/\S+$/.test(pay)) {
      toast(tr('The link must start with https://'));
      return;
    }
    try {
      await FB.db
        .collection('cfg')
        .doc('shop')
        .set({ pay, prices, note: $('shnote').value.trim().slice(0, 300) });
      await shopCfg();
      shopDraw();
      shopOrders();
      toast(tr('Saved'));
    } catch (x) {
      toast(tr('Not allowed.'));
    }
  } else if (b.dataset.oo) {
    const o = SHOP.o.find(q => q.id === b.dataset.o);
    if (!o) return;
    const k = b.dataset.oo;
    if (k === 'x') {
      await FB.db
        .collection('orders')
        .doc(o.id)
        .update({ st: 'no' })
        .catch(() => {});
      shopOrders();
      return;
    }
    ask(
      trf('Did the payment for {code} arrive? Give “{name}” {how}.', {
        code: o.id,
        name: tr(TIERN[o.tier]),
        how: tr(k === 'm' ? 'for a month' : 'forever')
      }),
      async () => {
        try {
          const m = (await modGet(o.uid, true)) || {},
            cur = tierOf(m) === o.tier && +m.vipTo > Date.now() ? +m.vipTo : Date.now(),
            to = k === 'm' ? cur + 31 * 864e5 : 0;
          const B = FB.db.batch();
          B.set(FB.db.collection('mod').doc(o.uid), { vip: o.tier, vipTo: to, by: myUid(), at: Date.now() }, { merge: true });
          B.update(FB.db.collection('orders').doc(o.id), { st: 'ok' });
          await B.commit();
          MOD[o.uid] = { ...m, vip: o.tier, vipTo: to };
          toast(tr('Saved'));
          shopOrders();
        } catch (x) {
          toast(tr('Not allowed.'));
        }
      },
      'Give'
    );
  }
});
/* консоль: до какого времени */
const adcCard48 = adcCard;
adcCard = function () {
  adcCard48();
  const s = $('adcvi'),
    x = adcUser();
  if (!s || !x || s.querySelector('[value=leg]')) return;
  s.insertAdjacentHTML(
    'beforeend',
    `<option value="leg"${(ADC.mod[x.uid] || {}).vip === 'leg' ? ' selected' : ''}>${esc(tr('Legend'))}</option>`
  );
  const m = ADC.mod[x.uid] || {};
  if (m.vip)
    s.closest('.fld').insertAdjacentHTML(
      'beforeend',
      `<small class="hint">${esc(+m.vipTo ? (+m.vipTo > Date.now() ? trf('Until {d}', { d: new Date(+m.vipTo).toLocaleDateString(cfg.lang) }) : tr('Expired')) : tr('Forever'))}</small>`
    );
};
$('adcl').addEventListener(
  'change',
  e => {
    if (e.target.id === 'adcvi') {
      const uid = ADC.uid;
      setTimeout(() => adcMod(uid, { vipTo: 0 }).catch(() => {}), 300);
    }
  },
  true
);
