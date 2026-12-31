/* ─── Цены, помощник магазина, заказы, статусы на 3 месяца ─── */
/* #цены, помощник магазина Voxi, мои заказы, все подробности покупки */
/* цены: владелец меняет их в настройках магазина; до этого берутся эти */
const SHDEF = {
  pay: 'https://www.donationalerts.com/r/wisper_228',
  p: { vip: [99, 1.1, 'm'], prem: [249, 2.7, 'm'], leg: [1490, 16, 'f'] }
};
const shRub = n => n.toLocaleString('ru-RU').replace(/\s/g, ' ');
function shPrice(k) {
  const d = SHDEF.p[k];
  if (!d) return '';
  const ru = (cfg.lang || 'en') === 'ru' || (cfg.lang || '') === 'hy' || (cfg.lang || '') === 'ka',
    v = shRub(d[0]) + ' ₽' + (ru ? '' : ' (≈ $' + d[1] + ')');
  return trf(d[2] === 'm' ? '{p} a month' : '{p} forever', { p: v });
}
shopCfg = (f =>
  async function () {
    await f.apply(this, arguments);
    const c = (SHOP.c = SHOP.c || {});
    if (!c.pay) c.pay = SHDEF.pay;
    const P = (c.prices = c.prices || {});
    for (const k of TIERS) if (!P[k]) P[k] = shPrice(k);
  })(shopCfg);
/* помощник */
const HLQ = [
  ['how', 'How do I buy a status?', 'buy|купить|покуп|оплат|pay|how|как'],
  [
    'diff',
    'What is the difference between VIP, Premium and Legend?',
    'differ|разниц|отлич|vip|премиум|premium|легенд|legend|что даёт|что дает|perks'
  ],
  ['time', 'I paid. When will the status arrive?', 'when|когда|долго|wait|жду|пришёл|пришел|arrive|статус не'],
  ['code', 'I forgot the code or wrote it wrong', 'code|код|забыл|ошиб|wrong|forgot|коммент|comment'],
  ['month', 'What happens when the month ends?', 'month|месяц|продл|extend|конч|закон|end|forever|навсегда'],
  ['gift', 'Can I give a status to a friend?', 'gift|подар|друг|friend'],
  ['safe', 'Is it safe? Who sees my card?', 'safe|безопас|карт|card|данн|мошен'],
  ['refund', 'Can I get my money back?', 'refund|верн|возврат|back|назад'],
  ['abroad', 'I am not in Russia. Can I pay?', 'abroad|country|стран|rus|росси|currency|валют|dollar|доллар|euro|евро'],
  ['donate', 'I just want to support Voxelify', 'donat|донат|поддерж|support|boosty|бусти|donationalerts'],
  ['age', 'I am under 18. Can I buy?', 'age|лет|возраст|18|parent|родител|младш|teen'],
  ['contact', 'I have another question', 'другой|another|question|вопрос|связ|contact|написать|создател|creator|wisper']
];
/* ответ помощника. Ниже дополнена 2 раза, все места: node tools/where.js hlA */
function hlA(k) {
  const L = s => `<li>${esc(s)}</li>`,
    P = (SHOP.c && SHOP.c.prices) || {};
  switch (k) {
    case 'how':
      return `<ol>${L(tr('Open the shop and press “Buy” on the status you want.'))}${L(tr('You get an order code like VX-AB12CD. Copy it.'))}${L(tr('Press “Pay”: DonationAlerts opens. Enter the price and paste the code and your @username into the message.'))}${L(tr('Come back and press “I paid”. Done!'))}</ol><p>${esc(tr('Your order is in “My orders” in the shop. You see there when the status is given.'))}</p>`;
    case 'diff':
      return `<div class="hltb">${TIERS.map(t => `<div class="hltc hl-${t}"><b>${ico('r_' + t)} ${esc(tr(TIERN[t]))}</b><em>${esc(P[t] || '')}</em><ul>${PERKS[t].map(p => L(tr(p))).join('')}</ul></div>`).join('')}</div>`;
    case 'time':
      return `<p>${esc(tr('The creator checks every payment by hand, usually within a day, often within an hour. The status appears by itself, you do not need to do anything.'))}</p><p>${esc(tr('Check “My orders” in the shop: “Waiting for the check” means it is on the way, “Given” means it is yours.'))}</p><p>${esc(tr('If more than two days have passed, write to the creator.'))}</p>`;
    case 'code':
      return `<p>${esc(tr('No problem. Write to the creator: your @username, the status, the amount and the time of the payment. A screenshot of the payment helps a lot.'))}</p><p>${esc(tr('Do not pay twice: one payment is enough, it will be found.'))}</p>`;
    case 'month':
      return `<p>${esc(tr('VIP and Premium last a month. When the month ends, the status, its frame and its background go away; everything else stays.'))}</p><p>${esc(tr('To extend, buy the same status again: press “Extend”. Legend is forever.'))}</p>`;
    case 'gift':
      return `<p>${esc(tr('Yes! Make an order as usual and write in the payment message: GIFT and the @username of your friend. The creator gives the status to your friend.'))}</p>`;
    case 'safe':
      return `<p>${esc(tr('You pay on DonationAlerts or Boosty, big payment services. Voxelify never sees your card and never asks for it.'))}</p><p class="hlwarn">${ico('shield')} ${esc(tr('Nobody from Voxelify will ever ask you for a card number, a code from SMS or a password. If someone does, it is a scammer: report them.'))}</p>`;
    case 'refund':
      return `<p>${esc(tr('If the status is not given yet, write to the creator: the order is cancelled and the money is returned. A payment by mistake? Write as soon as possible.'))}</p><p>${esc(tr('Payments are support for Voxelify; a status is our thanks for it.'))}</p>`;
    case 'abroad':
      return `<p>${esc(tr('Yes. DonationAlerts takes cards from many countries and other currencies; the amount is converted. Prices in other currencies are approximate.'))}</p>`;
    case 'donate':
      return `<p>${esc(tr('Thank you! Any amount helps. Support without buying a status does not give a status, but it keeps Voxelify without ads.'))}</p>${dnHtml(true)}`;
    case 'age':
      return `<p>${esc(tr('Please ask your parents before paying: it is their money too. With their permission you can pay as usual.'))}</p>`;
    case 'contact':
      return `<p>${esc(tr('Write to the creator @wisper. Add friends first: in Voxelify you can chat with friends.'))}</p><button class="tgbig" id="hlwis">${ico('users')} ${esc(tr('Open @wisper'))}</button>`;
  }
  return '';
}
vxDlg('hld', 'Helper Voxi', '', false);
function hlAv() {
  return `<span class="hlav">${typeof cube === 'function' ? cube('V', 34) : ''}</span>`;
}
function hlOpen(first) {
  const B = $('hldb');
  B.innerHTML = `<div class="hlch" id="hlch"></div><div class="hlqs" id="hlqs"></div><form class="hlin" id="hlin"><input id="hlq" maxlength="120" placeholder="${esc(tr('Ask a question…'))}" aria-label="${esc(tr('Ask a question…'))}"><button class="tgbig" aria-label="${esc(tr('Send'))}">${ico('send')}</button></form>`;
  hlSay('bot', `<p>${esc(tr('Hi! I am Voxi, the helper of the shop. Pick a question or write your own.'))}</p>`);
  hlChips();
  if (first) hlAsk(first);
  showAnim($('hld'));
  $('hlin').onsubmit = e => {
    e.preventDefault();
    const q = $('hlq').value.trim();
    if (!q) return;
    $('hlq').value = '';
    hlSay('me', `<p>${esc(q)}</p>`);
    const s = q.toLowerCase();
    let best = null,
      bs = 0;
    for (const [k, , kw] of HLQ) {
      const n = kw.split('|').filter(w => s.includes(w)).length;
      if (n > bs) {
        bs = n;
        best = k;
      }
    }
    setTimeout(() => {
      if (best) hlSay('bot', hlA(best));
      else hlSay('bot', `<p>${esc(tr('I did not understand. Try one of these questions, or write to the creator.'))}</p>`);
      hlChips();
    }, 350);
  };
}
function hlChips() {
  $('hlqs').innerHTML = HLQ.map(([k, q]) => `<button class="hlqb" data-hl="${k}">${esc(tr(q))}</button>`).join('');
}
/* задать вопрос помощнику */
function hlAsk(k) {
  const q = HLQ.find(x => x[0] === k);
  if (!q) return;
  hlSay('me', `<p>${esc(tr(q[1]))}</p>`);
  setTimeout(() => hlSay('bot', hlA(k)), 300);
}
function hlSay(who, html) {
  const C = $('hlch');
  if (!C) return;
  C.insertAdjacentHTML('beforeend', `<div class="hlm ${who}">${who === 'bot' ? hlAv() : ''}<div class="hlb">${html}</div></div>`);
  C.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' });
}
$('hldb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.hl) {
    hlAsk(b.dataset.hl);
    return;
  }
  if (b.id === 'hlwis') {
    const u = await handleUid('wisper');
    if (u) {
      vxHide('hld');
      vxHide('shd');
      pubOpen(u);
    } else toast(tr('Not found'));
  }
});
/* мои заказы, кнопка помощника и шаги в магазине */
async function shMine() {
  const B = $('shmine');
  if (!B) return;
  const u = myUid();
  if (!u || !FB) {
    B.innerHTML = '';
    return;
  }
  try {
    const q = await FB.db.collection('orders').where('uid', '==', u).limit(20).get();
    const L = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.at - a.at);
    if (!L.length) {
      B.innerHTML = '';
      return;
    }
    B.innerHTML =
      `<h4>${ico('list')} ${esc(tr('My orders'))}</h4>` +
      L.map(
        o =>
          `<div class="shmo ${esc(o.st)}"><span><b>${esc(o.id)}</b> · ${esc(tr(TIERN[o.tier] || ''))}<small>${esc(new Date(o.at).toLocaleString(cfg.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' }))}</small></span><em>${esc(tr({ new: 'Waiting for the check', ok: 'Given', no: 'Declined' }[o.st] || ''))}</em></div>`
      ).join('');
  } catch (e) {
    B.innerHTML = '';
  }
}
shopDraw = (f =>
  function () {
    const r = f.apply(this, arguments),
      B = $('shdb');
    if (!B) return r;
    if (!B.querySelector('.shhl'))
      B.insertAdjacentHTML(
        'afterbegin',
        `<button class="shhl" id="shhl">${hlAv()}<span><b>${esc(tr('Helper Voxi'))}</b><small>${esc(tr('How to buy, when the status arrives, refunds and more'))}</small></span>${ico('chev')}</button>`
      );
    const st = B.querySelector('#shbuy');
    if (st && !$('shmine')) st.insertAdjacentHTML('afterend', '<div id="shmine"></div>');
    if (!B.querySelector('.shsteps')) {
      const h = B.querySelector('.dnbx');
      (h || B.firstElementChild).insertAdjacentHTML(
        'afterend',
        `<div class="shsteps">${['Pick a status', 'Pay with the code in the message', 'Press “I paid”', 'Get the status'].map((s, i) => `<div><i>${i + 1}</i><span>${esc(tr(s))}</span></div>`).join('')}</div>`
      );
    }
    if (!B.querySelector('.shleg'))
      B.insertAdjacentHTML(
        'beforeend',
        `<p class="hint shleg">${ico('shield')} ${esc(tr('Payment goes through DonationAlerts; Voxelify never sees your card. Payments are support for Voxelify; a status is our thanks for it.'))}</p>`
      );
    shMine();
    return r;
  })(shopDraw);
$('shdb').addEventListener('click', e => {
  if (e.target.closest('#shhl')) hlOpen();
  if (e.target.closest('#shok')) setTimeout(shMine, 1500);
});
/* помощник и в окне поддержки */
dnOpen = (f =>
  function () {
    f.apply(this, arguments);
    const B = $('dndb');
    if (B && !B.querySelector('.shhl'))
      B.insertAdjacentHTML(
        'beforeend',
        `<button class="shhl" id="dnhl">${hlAv()}<span><b>${esc(tr('Helper Voxi'))}</b><small>${esc(tr('Questions about payments and statuses'))}</small></span>${ico('chev')}</button>`
      );
    const h = $('dnhl');
    if (h)
      h.onclick = () => {
        vxHide('dnd');
        hlOpen();
      };
  })(dnOpen);
if (!IC.chev) IC.chev = '<path d="M9 6l6 6-6 6"/>';
if (!IC.send) IC.send = '<path d="M4 12l16-8-6 16-2-7z"/>';
/* #каждый статус на 3 месяца: VIP 100 ₽, Premium 200 ₽, Legend 500 ₽ */
SHDEF.p = { vip: [100, 1.2, 'q'], prem: [200, 2.4, 'q'], leg: [500, 6, 'q'] };
shPrice = (f =>
  function (k) {
    const d = SHDEF.p[k];
    if (!d || d[2] !== 'q') return f(k);
    const l = cfg.lang || 'en',
      ru = l === 'ru' || l === 'hy' || l === 'ka',
      v = shRub(d[0]) + ' ₽' + (ru ? '' : ' (≈ $' + d[1] + ')');
    return trf('{p} for 3 months', { p: v });
  })(shPrice);
{
  const q = HLQ.find(x => x[0] === 'month');
  if (q) q[1] = 'What happens when the 3 months end?';
}
hlA = (f =>
  function (k) {
    if (k === 'month')
      return `<p>${esc(tr('VIP, Premium and Legend last 3 months. When they end, the status, its frame and its background go away; everything else stays.'))}</p><p>${esc(tr('To extend, buy the same status again: press “Extend”. The new 3 months are added to the time you have left.'))}</p>`;
    return f(k);
  })(hlA);
/* #выключатель в таблице лидеров скрывает вас, а не стирает время */
lbFetch = (f =>
  async function (t) {
    const L = await f(t);
    return L.filter(x => !(x.d && x.d.lb === false));
  })(lbFetch);
async function lbEnsure() {
  const u = myUid();
  if (!u || !FB) return;
  try {
    const R = FB.db.collection('lb').doc(u),
      s = await R.get();
    if (!s.exists) await R.set({ lt: 0, at: firebase.firestore.FieldValue.serverTimestamp() });
  } catch (e) {}
}
$('lbdb').addEventListener(
  'click',
  async e => {
    const b = e.target.closest && e.target.closest('#lbme');
    if (!b) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const on = prof.lb !== false && prof.sl !== false;
    prof.lb = !on;
    if (!on) prof.sl = true;
    profSave();
    try {
      fbPush();
    } catch (x) {}
    if (!on) {
      await lbEnsure();
      setTimeout(lbPush, 65000);
      setTimeout(lbPush, 130000);
    }
    for (const k in LB.C) delete LB.C[k];
    setTimeout(lbDraw, on ? 0 : 1200);
    toast(tr(on ? 'You are hidden from the leaderboard. Your time is kept.' : 'You are in the leaderboard again.'));
  },
  true
);
lbDraw = (f =>
  async function () {
    await f.apply(this, arguments);
    const B = $('lbdb'),
      u = myUid();
    if (!B || !u || prof.lb === false || prof.sl === false || B.querySelector('.lbhint')) return;
    if (B.querySelector(`[data-uid="${u}"]`)) return;
    const sw = $('lbme');
    if (sw)
      sw.insertAdjacentHTML(
        'beforebegin',
        `<p class="hint lbhint">${esc(tr(LB.tab === 'f' ? 'You will appear here when you have followers.' : 'You will appear here after a few minutes of music.'))}</p>`
      );
  })(lbDraw);
