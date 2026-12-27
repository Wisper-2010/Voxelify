/* ─── Подарки, значки, виртуальный микрофон, свои звуки, голосование ─── */
/* ================= #Подарки из консоли, «Знает основателя», до 3 значков у имени, имена до 20 знаков ================= */
const NAMEMAX = 20;
/* #подарки: лежат в mod/{uid}.gifts, писать туда может только основатель */
const GKEY = { cov: 'cov', frm: 'frm', stk: 'stk' };
function myGifts() {
  const u = myUid();
  if (!u) return {};
  if (MODT[u]) return myMod().gifts || {};
  try {
    const c = JSON.parse(localStorage.getItem('voxelify-gifts') || 'null');
    if (c && c.u === u) return c.g || {};
  } catch (e) {}
  return {};
}
const giftHas = (g, kind, k) => !!(g && Array.isArray(g[kind]) && g[kind].includes(k));
const unlocked44 = unlocked;
unlocked = function (kind, k) {
  return giftHas(myGifts(), kind, k) || unlocked44(kind, k);
};
const badgeOn = k => isFounder() || !!bdg.e[k] || giftHas(myGifts(), 'bdg', k);
/* все мои значки */
function myBadges() {
  return BADGES.map(b => b[0]).filter(badgeOn);
}
const canPic44 = canPic;
canPic = function () {
  return canPic44() || !!myMod().friend || giftHas(myGifts(), 'bg', 'pic');
};
fdSync = function () {
  const on = isFounder() || giftHas(myGifts(), 'bg', 'founder');
  if (on === fdOn) return;
  fdOn = on;
  if (on) CBK.founder = 'Founder';
  else delete CBK.founder;
  try {
    const o = JSON.parse(localStorage.getItem('voxelify-cbg') || 'null');
    if (o) CB = cbClean(o);
  } catch (e) {}
  if (cfg.bgtpl === 'custom') bgRender();
  mebUpd();
  if (!$('prof').hidden) profDraw();
};
const giftN = g => Object.values(g || {}).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
function giftSync() {
  const u = myUid();
  if (!u || !MODT[u]) return;
  const g = myMod().gifts || {},
    fr = (myMod().friend ? 1 : 0) + (myMod().first ? 1 : 0);
  let old = null;
  try {
    old = JSON.parse(localStorage.getItem('voxelify-gifts') || 'null');
  } catch (e) {}
  const was = old && old.u === u ? giftN(old.g) + (+old.f || 0) : 0,
    now = giftN(g) + fr;
  try {
    localStorage.setItem('voxelify-gifts', JSON.stringify({ u, g, f: fr }));
  } catch (e) {}
  if (now > was && !isFounder()) eggGlow(tr('A gift from the founder'), tr('Something new is waiting in your profile.'));
  fdSync();
  if (!$('prof').hidden) profDraw();
}
const meLoad44 = meLoad;
meLoad = async function () {
  await meLoad44();
  giftSync();
};

/* #значки у имени: до 3, человек выбирает сам */
IC.friendb =
  '<defs><linearGradient id="vxfr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4fe3ff"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#ff5fb0"/></linearGradient></defs><path d="M12 1.2l2.500 1.900 3.100-.3 1.200 2.900 2.900 1.200-.3 3.100L23.300 12l-1.900 2.500.3 3.100-2.900 1.200-1.200 2.900-3.100-.3L12 23.300l-2.500-1.900-3.100.3-1.200-2.900-2.900-1.200.3-3.100L.7 12l1.900-2.500-.3-3.100 2.900-1.200 1.200-2.900 3.100.3z" fill="url(#vxfr)" stroke="none"/><path d="M12 17.300s-5.100-3-5.100-6.500a2.700 2.700 0 0 1 5.100-1.200 2.700 2.700 0 0 1 5.100 1.200c0 3.500-5.100 6.500-5.100 6.500z" fill="#fff" stroke="none"/>'.replace(
    /(\d)00\b/g,
    '$1'
  );
const SPB = {
  owner: ['crownb', 'Founder of Voxelify'],
  admin: ['shieldb', 'Administrator'],
  friend: ['friendb', 'Knows the founder'],
  verified: ['verified', 'Verified']
};
let spHas = (m, k) =>
  k === 'friend'
    ? !!m.friend
    : k === 'helper'
      ? isHelper(m)
      : k === 'first'
        ? !!m.first
        : k === 'verified'
          ? !!m.verified
          : m.role === k;
const eqHtml = x => {
  if (x.startsWith('s:')) {
    const k = x.slice(2),
      [i, n] = SPB[k];
    return `<span class="${k === 'verified' ? 'vbadge' : 'rbadge ' + k}" title="${esc(tr(n))}">${ico(i)}</span>`;
  }
  const b = BADGES.find(y => y[0] === x.slice(2));
  return b ? `<span class="ebdg" title="${esc(tr(b[2]))}">${ico(b[1])}</span>` : '';
};
let TAGD = null,
  TAGOWN = false;
/* значки у имени: выбранные самим человеком, потом отметки SCAM и BAN. Чьё это имя, говорит withTag */
function modTags(m) {
  m = m || {};
  return (
    eqOf(TAGD, m, TAGOWN).map(eqHtml).join('') +
    (m.scam ? '<span class="mtag scam">SCAM</span>' : '') +
    (m.ban ? '<span class="mtag ban">BAN</span>' : '')
  );
}
const withTag = (d, own, f) => {
  const a = TAGD,
    b = TAGOWN;
  TAGD = d;
  TAGOWN = own;
  try {
    return f();
  } finally {
    TAGD = a;
    TAGOWN = b;
  }
};
/* список значков в профиле. Нажатие на полученный надевает его к имени */
function badgesHtml() {
  const m = myMod(),
    on = eqOf(prof, m, true),
    card = (id, i, n, d, got) =>
      `<div class="bdg${got ? ' on' : ''}${on.includes(id) ? ' eq' : ''}"${got && loggedIn() ? ` data-eq="${id}" role="button" tabindex="0" aria-pressed="${on.includes(id)}"` : ''} title="${esc(tr(d))}"><span class="bdi">${ico(i)}</span><b>${esc(tr(n))}</b><small>${esc(tr(d))}</small></div>`,
    /* за что дают особые значки */
    why = {
      owner: 'You created Voxelify',
      admin: 'Helps to keep order',
      friend: 'Given personally by the founder',
      verified: 'The profile is verified',
      first: 'Here since the very beginning',
      helper: 'Helped the project with an idea or work'
    };
  /* основатель носит сколько угодно значков, остальные — до трёх */
  const hint = isFounder()
    ? trf('Tap a badge to wear it next to your name: {n}', { n: on.length })
    : trf('Tap a badge to wear it next to your name: {n} of 3', { n: on.length });
  return (
    `<p class="hint bdgh">${esc(hint)}</p>` +
    Object.keys(SPB)
      .filter(k => spHas(m, k))
      .map(k => card('s:' + k, SPB[k][0], SPB[k][1], why[k] || 'Given by the lead developer', true))
      .join('') +
    BADGES.map(([k, i, n, d]) => card('b:' + k, i, n, d, badgeOn(k))).join('')
  );
}
$('pbdg').addEventListener('click', e => {
  const b = e.target.closest('[data-eq]');
  if (b) eqTog(b.dataset.eq);
});
$('pbdg').addEventListener('keydown', e => {
  const b = e.target.closest('[data-eq]');
  if (b && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    eqTog(b.dataset.eq);
  }
});

/* #имена до 20 знаков */
const nameCut = s =>
  String(s || '')
    .trim()
    .slice(0, NAMEMAX);
for (const a of ACC.list) if (a.name && a.name.length > NAMEMAX) a.name = nameCut(a.name);
$('pfn').maxLength = NAMEMAX;

/* #консоль: «Выдать вещи» */
ADC.g = '';
const ADCG = { cov: 'Covers', frm: 'Frames', stk: 'Stickers', bdg: 'Badges', bg: 'Backgrounds' };
const gAll = () => ({
  cov: Object.keys(COVERS).filter(k => k && k !== 'img'),
  frm: Object.keys(FRAMES).filter(Boolean),
  stk: Object.keys(STKR),
  bdg: BADGES.map(b => b[0]),
  bg: ['founder', 'pic']
});
/* то, что и так есть у всех, не показываем */
const gList = k => {
  const free = {
    cov: x => COVERS[x][1] === null && x !== 'founder',
    frm: x => !FRAMES[x][1],
    stk: x => STKFREE.includes(x),
    bdg: () => false,
    bg: () => false
  }[k];
  return gAll()[k].filter(x => !free(x));
};
function adcGifts() {
  const x = adcUser(),
    d = x.d || {},
    g = (ADC.mod[x.uid] || {}).gifts || {},
    k = ADC.g,
    has = v => giftHas(g, k, v),
    L = gList(k),
    pic = v =>
      k === 'cov'
        ? `<span class="rwc" style="${covStyle({ cover: v, col: d.col })}"></span>`
        : k === 'frm'
          ? avFr({ name: d.name || d.handle, col: d.col, av: d.av, frame: v }, 40)
          : k === 'stk'
            ? `<span class="rws">${STKR[v]}</span>`
            : k === 'bdg'
              ? `<span class="bdi">${ico(BADGES.find(b => b[0] === v)[1])}</span>`
              : `<span class="bdi">${ico(v === 'pic' ? 'image' : 'crown')}</span>`,
    nm = v =>
      k === 'cov'
        ? tr(COVERS[v][0])
        : k === 'frm'
          ? tr(FRAMES[v][0])
          : k === 'bdg'
            ? tr(BADGES.find(b => b[0] === v)[2])
            : k === 'bg'
              ? tr(v === 'pic' ? 'Own picture' : 'Founder')
              : '';
  $('adcl').innerHTML =
    `<button class="adcb" data-adcg="">${ico('back')} ${esc(d.name || d.handle || '')}</button><div class="adcf">${Object.entries(
      ADCG
    )
      .map(
        ([q, n]) =>
          `<button class="${q === k ? 'on' : ''}" data-adcg="${q}">${esc(tr(n))} <i>${gList(q).filter(v => giftHas(g, q, v)).length}/${gList(q).length}</i></button>`
      )
      .join(
        ''
      )}</div><div class="adcga"><button data-adcga="1">${esc(tr('Give all of these'))}</button><button data-adcga="0">${esc(tr('Take all of these back'))}</button><button data-adcga="2">${esc(tr('Give absolutely everything'))}</button></div><div class="rwg">${L.map(v => `<button class="rwd adcgt${has(v) ? ' sel' : ''}" data-adcgv="${esc(v)}" aria-pressed="${has(v)}">${pic(v)}<small>${esc(nm(v))}</small></button>`).join('')}</div>`;
}
/* подарить вещь человеку */
async function adcGive(f) {
  const uid = ADC.uid,
    g = { ...((ADC.mod[uid] || {}).gifts || {}) };
  for (const k in ADCG) g[k] = [...(((ADC.mod[uid] || {}).gifts || {})[k] || [])];
  f(g);
  await adcRun(() => adcMod(uid, { gifts: g }));
}
const adcCard44 = adcCard;
adcCard = function () {
  if (!adcUser()) {
    ADC.g = '';
    adcCard44();
    return;
  }
  if (ADC.g && !ADC.ed) {
    $('adcsheet').classList.add('one');
    const t = $('adcl').scrollTop;
    adcGifts();
    $('adcl').scrollTop = t;
    return;
  }
  const x = adcUser(),
    m = ADC.mod[x.uid] || {},
    self = myUid() === x.uid;
  withTag(x.d, false, adcCard44);
  if (ADC.ed) return;
  const v = $('adcl').querySelector('[data-adc=ver]');
  if (v)
    v.insertAdjacentHTML(
      'afterend',
      `<button class="adcr" data-adc2="friend" role="switch" aria-checked="${!!m.friend}"><span><b>${esc(tr('Knows the founder'))}</b><small>${esc(tr('Above the check mark: a glowing badge, and everything the check mark gives'))}</small></span><i class="adsw${m.friend ? ' on' : ''}"></i></button>`
    );
  const n = giftN(m.gifts),
    o = $('adcl').querySelector('[data-adc=open]');
  if (!self && o)
    o.parentNode.insertAdjacentHTML(
      'beforeend',
      `<button class="adcr" data-adcg="cov"><span><b>${esc(tr('Give things'))}</b><small>${esc(n ? trf('Given: {n}. Covers, frames, stickers, badges, backgrounds', { n }) : tr('Covers, frames, stickers, badges, backgrounds'))}</small></span><i class="adchv" aria-hidden="true">›</i></button>`
    );
};
$('adcl').addEventListener('click', e => {
  let b;
  if ((b = e.target.closest('[data-adcg]'))) {
    ADC.g = b.dataset.adcg;
    $('adcl').scrollTop = 0;
    adcCard();
  } else if ((b = e.target.closest('[data-adc2=friend]'))) {
    const uid = ADC.uid,
      on = !(ADC.mod[uid] || {}).friend;
    adcRun(() => adcMod(uid, { friend: on }));
  } else if ((b = e.target.closest('[data-adcgv]'))) {
    const v = b.dataset.adcgv,
      k = ADC.g;
    adcGive(g => {
      const i = g[k].indexOf(v);
      i < 0 ? g[k].push(v) : g[k].splice(i, 1);
    });
  } else if ((b = e.target.closest('[data-adcga]'))) {
    const n = b.dataset.adcga,
      k = ADC.g;
    adcGive(g => {
      if (n === '2') for (const q in ADCG) g[q] = gList(q);
      else g[k] = n === '1' ? gList(k) : [];
    });
  }
});
const adcPick44 = adcPick;
adcPick = function (uid) {
  ADC.g = '';
  return adcPick44(uid);
};
const adcDraw44 = adcDraw;
adcDraw = function () {
  if (!ADC.uid) ADC.g = '';
  return adcDraw44();
};

/* общее маленькое окно с заголовком */
function vxDlg(id, title, body, wide) {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="${id}" class="vxd" hidden><div class="vxs${wide ? ' w' : ''}" role="dialog" aria-label="${esc(tr(title))}"><div class="sh"><h2>${esc(tr(title))}</h2><button class="g" data-vxx aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="vxb" id="${id}b">${body || ''}</div></div></div>`
  );
  const d = $(id);
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-vxx]')) vxHide(id);
  });
  return d;
}
/* закрыть его */
function vxHide(id) {
  const d = $(id);
  if (d.hidden) return;
  hideAnim(d);
  d.dispatchEvent(new Event('vxclose'));
}
addEventListener(
  'keydown',
  e => {
    if (e.key !== 'Escape' || !$('ask').hidden) return;
    const l = [...document.querySelectorAll('.vxd:not([hidden])')].pop();
    if (l) {
      e.stopImmediatePropagation();
      vxHide(l.id);
    }
  },
  true
);
/* #раздел со стрелкой: закрыт он или открыт, приложение помнит. Из длинного списка видны первые 10, остальное за «Показать ещё» */
const VXFO = {};
try {
  Object.assign(VXFO, JSON.parse(localStorage.getItem('voxelify-fold') || '{}'));
} catch (e) {}
function vxFold(k, title, L, open, noN) {
  const on = k in VXFO ? VXFO[k] : !!open,
    head = L.slice(0, 10),
    more = L.slice(10);
  return `<details class="vxf" data-fold="${esc(k)}"${on ? ' open' : ''}><summary><b>${esc(title)}</b>${noN ? '' : `<i>${L.length}</i>`}${ico('chev')}</summary><div class="vxfb">${head.join('')}${more.length ? `<details class="vxfm" data-fold="${esc(k)}+"${VXFO[k + '+'] ? ' open' : ''}><summary>${esc(trf('Show more ({n})', { n: more.length }))}</summary>${more.join('')}</details>` : ''}</div></details>`;
}
document.addEventListener(
  'toggle',
  e => {
    const k = e.target.dataset && e.target.dataset.fold;
    if (!k || !e.target.isConnected || (k in VXFO && VXFO[k] === e.target.open)) return;
    VXFO[k] = e.target.open;
    /* «Показать ещё» помним только до перезапуска */
    libW('voxelify-fold', Object.fromEntries(Object.entries(VXFO).filter(([q]) => !q.endsWith('+'))));
  },
  true
);
const vxSw = (id, on, t, s) =>
  `<button class="adcr" id="${id}" role="switch" aria-checked="${!!on}"><span><b>${esc(tr(t))}</b>${s ? `<small>${esc(tr(s))}</small>` : ''}</span><i class="adsw${on ? ' on' : ''}"></i></button>`;
const vxRg = (id, t, min, max, step, v) =>
  `<div class="rb nm vxr"><span>${esc(tr(t))}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(tr(t))}"><em id="${id}v"></em></div>`;
Object.assign(IC, {
  pad: '<rect x="3" y="3" width="7.500" height="7.500" rx="1.500"/><rect x="13.500" y="3" width="7.500" height="7.500" rx="1.500"/><rect x="3" y="13.500" width="7.500" height="7.500" rx="1.500"/><rect x="13.500" y="13.500" width="7.500" height="7.500" rx="1.500"/>'.replace(
    /(\d)00"/g,
    '$1"'
  ),
  vote: '<path d="M4 12l5 5L20 6"/><path d="M4 20h16"/>',
  cloudup:
    '<path d="M7 18a4.500 4.500 0 0 1-.500-9A6 6 0 0 1 18 8a4.500 4.500 0 0 1 0 10"/><path d="M12 20v-8M9 14.500l3-3 3 3"/>'.replace(
      /(\d)00/g,
      '$1'
    ),
  obs: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M8 13v-2M11 13V9M14 13v-3M17 13v-1"/>'
});

/* #звуковые эффекты: глубина реверберации, высота, усиление баса. Стоят перед fadeG, поэтому плавный переход (fadeG, xaG, xfMix) не тронут */
var F2 = {};
const FXL = { fxrv: [0, 100, 0], fxpt: [-12, 12, 0], fxbb: [0, 100, 0] };
const fxN = k => {
  const [a0, b, d] = FXL[k],
    v = +cfg[k];
  return isFinite(v) ? Math.max(a0, Math.min(b, v)) : d;
};
const F2W = `class P extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'r',defaultValue:1,minValue:.25,maxValue:4}]}constructor(){super();this.n=16384;this.b=[new Float32Array(this.n),new Float32Array(this.n)];this.w=0;this.p=0}
process(I,O,q){const i=I[0],o=O[0],r=q.r[0],N=this.n,W=Math.floor(sampleRate*.052),L=o[0].length;for(let s=0;s<L;s++){for(let c=0;c<2;c++)this.b[c][this.w]=i.length?(i[c]||i[0])[s]:0;this.p+=(1-r)/W;this.p-=Math.floor(this.p);const p2=(this.p+.5)%1,g=Math.pow(Math.sin(Math.PI*this.p),2);for(let c=0;c<o.length;c++){const b=this.b[Math.min(c,1)],rd=d=>{let x=this.w-d*W-2;x=(x%N+N)%N;const k=Math.floor(x),f=x-k;return b[k]*(1-f)+b[(k+1)%N]*f};o[c][s]=rd(this.p)*g+rd(p2)*(1-g)}this.w=(this.w+1)%N}return true}}registerProcessor('vx-pitch',P)`;
/* дополнительная цепочка эффектов: высота, эхо, 8D */
function f2Graph() {
  if (!ctx || F2.bb || !levG || !gainN) return !!F2.bb;
  try {
    const c = ctx,
      bb = c.createBiquadFilter(),
      pk = c.createBiquadFilter(),
      tr0 = c.createGain(),
      dj = c.createBiquadFilter();
    bb.type = 'lowshelf';
    bb.frequency.value = 110;
    bb.gain.value = 0;
    pk.type = 'peaking';
    pk.frequency.value = 58;
    pk.Q.value = 0.9;
    pk.gain.value = 0;
    dj.type = 'allpass';
    dj.frequency.value = 1000;
    levG.disconnect(gainN);
    levG.connect(bb);
    bb.connect(pk);
    pk.connect(tr0);
    tr0.connect(dj);
    dj.connect(gainN);
    Object.assign(F2, { bb, pk, tr: tr0, dj, on: false });
    return true;
  } catch (e) {
    return false;
  }
}
async function f2Pitch() {
  const n = fxN('fxpt'),
    want = n !== 0;
  if (!F2.bb) return;
  if (want && !F2.pn) {
    if (F2.ld) return;
    F2.ld = true;
    try {
      if (!ctx.audioWorklet) throw 0;
      const u = URL.createObjectURL(new Blob([F2W], { type: 'text/javascript' }));
      try {
        await ctx.audioWorklet.addModule(u);
      } finally {
        URL.revokeObjectURL(u);
      }
      F2.pn = new AudioWorkletNode(ctx, 'vx-pitch', { outputChannelCount: [2] });
    } catch (e) {
      F2.ld = false;
      if (!F2.no) {
        F2.no = 1;
        toast(tr('This browser can’t change the pitch'));
      }
      return;
    }
    F2.ld = false;
  }
  const k = fxN('fxpt') !== 0;
  if (F2.pn && k) F2.pn.parameters.get('r').setTargetAtTime(Math.pow(2, fxN('fxpt') / 12), ctx.currentTime, 0.03);
  if (F2.pn && k !== F2.on) {
    try {
      F2.dj.disconnect();
      if (k) {
        F2.dj.connect(F2.pn);
        F2.pn.connect(gainN);
      } else {
        F2.pn.disconnect();
        F2.dj.connect(gainN);
      }
      F2.on = k;
    } catch (e) {}
  }
}
/* перенести ползунки эффектов в эту цепочку */
function f2Apply() {
  if (!ctx || !f2Graph()) return;
  const t = ctx.currentTime,
    b = fxN('fxbb') / 100;
  F2.bb.gain.setTargetAtTime(b * 11, t, 0.05);
  F2.pk.gain.setTargetAtTime(b * 5, t, 0.05);
  F2.tr.gain.setTargetAtTime(Math.pow(10, (-b * 4.5) / 20), t, 0.05);
  if (rvW)
    rvW.gain.setTargetAtTime(
      Math.max({ slowed: 0.5, uslow: 0.9, reverb: 0.75 }[cfg.sfx] || 0, (fxN('fxrv') / 100) * 1.05),
      t,
      0.08
    );
  f2Pitch();
}
const fxApply45 = fxApply;
fxApply = function () {
  fxApply45();
  f2Apply();
  f2UI();
};
const FXB = [
  ['Off', {}],
  ['Night drive', { fxrv: 40, fxpt: -2, fxbb: 35 }],
  ['Concert hall', { fxrv: 75 }],
  ['Club', { fxrv: 12, fxbb: 70 }],
  ['Helium', { fxpt: 6 }],
  ['Deep voice', { fxpt: -5, fxbb: 20 }]
];
let FXP = [];
try {
  FXP = (JSON.parse(localStorage.getItem('voxelify-fxp') || '[]') || [])
    .filter(p => p && typeof p.n === 'string' && p.v)
    .slice(0, 20);
} catch (e) {}
const fxpSave = () => {
  try {
    localStorage.setItem('voxelify-fxp', JSON.stringify(FXP));
  } catch (e) {}
};
const fxNow = () => ({ fxrv: fxN('fxrv'), fxpt: fxN('fxpt'), fxbb: fxN('fxbb'), sfx: cfg.sfx || '', s8d: !!cfg.s8d });
function fxSet(v) {
  cfg.fxrv = +v.fxrv || 0;
  cfg.fxpt = +v.fxpt || 0;
  cfg.fxbb = +v.fxbb || 0;
  if ('sfx' in v) cfg.sfx = ['slowed', 'slow', 'uslow', 'reverb', 'nightcore'].includes(v.sfx) ? v.sfx : '';
  if ('s8d' in v) cfg.s8d = !!v.s8d;
  persist();
  graph();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  fxApply();
}
$('sfxseg')
  .closest('.fld')
  .insertAdjacentHTML(
    'afterend',
    `<div class="fld" id="fx2"><span>${esc(tr('Fine tuning'))}</span>${vxRg('fxrv', 'Reverb depth', 0, 100, 1, 0)}${vxRg('fxpt', 'Pitch', -12, 12, 1, 0)}${vxRg('fxbb', 'Bass boost', 0, 100, 1, 0)}<div class="rb wrap" id="fxpl"></div><div class="rb"><input type="text" id="fxpn" class="num txt" maxlength="24" placeholder="${esc(tr('Preset name'))}" aria-label="${esc(tr('Preset name'))}" autocomplete="off"><button class="tg" id="fxps">${esc(tr('Save preset'))}</button></div><div class="rb"><button class="tg" id="vmgo">${ico('mic')} ${esc(tr('Soundpad and virtual microphone'))}</button></div></div>`
  );
/* показать эффекты в окне звука */
function f2UI() {
  const f = $('fx2');
  if (!f) return;
  for (const k in FXL) {
    const e = $(k);
    if (document.activeElement !== e || e.value != fxN(k)) e.value = fxN(k);
    $(k + 'v').textContent = k === 'fxpt' ? (fxN(k) > 0 ? '+' : '') + fxN(k) : fxN(k) + '%';
  }
  const n = JSON.stringify(fxNow()),
    same = v =>
      JSON.stringify({ fxrv: +v.fxrv || 0, fxpt: +v.fxpt || 0, fxbb: +v.fxbb || 0, sfx: v.sfx || '', s8d: !!v.s8d }) === n;
  $('fxpl').innerHTML =
    FXB.map(([t, v], i) => `<button class="tg${same(v) ? ' on' : ''}" data-fxb="${i}">${esc(tr(t))}</button>`).join('') +
    FXP.map(
      (p, i) =>
        `<span class="fxp${same(p.v) ? ' on' : ''}"><button class="tg${same(p.v) ? ' on' : ''}" data-fxu="${i}">${esc(p.n)}</button><button class="g" data-fxd="${i}" aria-label="${esc(tr('Delete'))}">${ico('x')}</button></span>`
    ).join('');
}
for (const k in FXL)
  $(k).oninput = e => {
    cfg[k] = +e.target.value;
    persist();
    graph();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    fxApply();
  };
$('fxpl').addEventListener('click', e => {
  let b;
  if ((b = e.target.closest('[data-fxb]'))) fxSet({ sfx: '', s8d: false, ...FXB[+b.dataset.fxb][1] });
  else if ((b = e.target.closest('[data-fxu]'))) fxSet(FXP[+b.dataset.fxu].v);
  else if ((b = e.target.closest('[data-fxd]'))) {
    FXP.splice(+b.dataset.fxd, 1);
    fxpSave();
    f2UI();
  }
});
function fxpAdd() {
  const n = $('fxpn').value.trim().slice(0, 24);
  if (!n) {
    $('fxpn').focus();
    return;
  }
  const i = FXP.findIndex(p => p.n === n);
  if (i < 0 && FXP.length >= 20) {
    toast(tr('Up to 20 presets'));
    return;
  }
  const o = { n, v: fxNow() };
  i < 0 ? FXP.push(o) : (FXP[i] = o);
  fxpSave();
  $('fxpn').value = '';
  f2UI();
  toast(tr('Preset saved'));
}
$('fxps').onclick = fxpAdd;
$('fxpn').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    fxpAdd();
  }
};
f2UI();

IC.speak =
  IC.speak || '<path d="M3 10v4h4l6 5V5L7 10z"/><path d="M17 8a5 5 0 0 1 0 8M19.500 5a9 9 0 0 1 0 14"/>'.replace(/500/g, '5');
/* звуковой движок для саундпада (будит его, если уснул) */
function djCtx() {
  graph();
  const c = ctx || (uctx = uctx || new (window.AudioContext || window.webkitAudioContext)());
  if (c.state === 'suspended') c.resume();
  return c;
}

/* #виртуальный микрофон и саундпад. Страница не может создать системный микрофон: звук идёт в звонки Voxelify и на выбранный выход (виртуальный кабель) */
var VM = { o: { call: false, gain: 100, dev: '', out: false, mic: false, micg: 100, hear: true } };
try {
  const v = JSON.parse(localStorage.getItem('voxelify-vm') || 'null');
  if (v) Object.assign(VM.o, v, { out: false, mic: false });
} catch (e) {}
const vmSave = () => {
  try {
    localStorage.setItem('voxelify-vm', JSON.stringify(VM.o));
  } catch (e) {}
};
function vmInit() {
  graph();
  if (!ctx || VM.bus) return !!VM.bus;
  try {
    const c = ctx;
    VM.bus = c.createGain();
    VM.mus = c.createGain();
    VM.pad = c.createGain();
    VM.mon = c.createGain();
    an.connect(VM.mus);
    VM.mus.connect(VM.bus);
    VM.pad.connect(VM.bus);
    VM.pad.connect(VM.mon);
    VM.mon.connect(c.destination);
    VM.cg = c.createGain();
    VM.bus.connect(VM.cg);
    vmApply();
    return true;
  } catch (e) {
    return false;
  }
}
function vmApply() {
  if (!VM.bus) return;
  const t = ctx.currentTime;
  VM.bus.gain.setTargetAtTime(Math.max(0, Math.min(2, VM.o.gain / 100)), t, 0.04);
  VM.mon.gain.setTargetAtTime(VM.o.hear ? 1 : 0, t, 0.04);
  VM.cg.gain.setTargetAtTime(VM.o.call ? 1 : 0, t, 0.04);
  if (VM.mg) VM.mg.gain.setTargetAtTime(VM.o.micg / 100, t, 0.04);
}
/* звонок или голос в комнате: микрофон, музыка и кнопки саундпада одной дорожкой */
function vmMix(mic) {
  try {
    if (!VM.o.call || !vmInit() || ctx.state !== 'running') return mic;
    const s = ctx.createMediaStreamSource(mic),
      d = ctx.createMediaStreamDestination();
    s.connect(d);
    VM.cg.connect(d);
    const tk = d.stream.getAudioTracks()[0],
      st = tk.stop.bind(tk);
    tk.stop = () => {
      st();
      try {
        s.disconnect();
        VM.cg.disconnect(d);
      } catch (e) {}
      mic.getTracks().forEach(x => x.stop());
    };
    return d.stream;
  } catch (e) {
    return mic;
  }
}
/* вывод звука на выбранное устройство (виртуальный кабель) */
async function vmOut(on) {
  if (!on) {
    VM.o.out = false;
    if (VM.el) {
      VM.el.pause();
      VM.el.srcObject = null;
      VM.el = null;
    }
    if (VM.dst) {
      try {
        VM.bus.disconnect(VM.dst);
      } catch (e) {}
      VM.dst = null;
    }
    vmMic(false);
    vmDraw();
    return;
  }
  if (!('setSinkId' in HTMLMediaElement.prototype)) {
    toast(tr('Choosing a device works in Chrome and Edge on a computer'));
    return;
  }
  if (!vmInit()) {
    toast(tr('Play something first'));
    return;
  }
  if (!VM.o.dev) {
    toast(tr('Choose a device first'));
    return;
  }
  try {
    VM.dst = ctx.createMediaStreamDestination();
    VM.bus.connect(VM.dst);
    VM.el = new Audio();
    VM.el.srcObject = VM.dst.stream;
    await VM.el.setSinkId(VM.o.dev);
    await VM.el.play();
    VM.o.out = true;
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) {
    toast(tr('This device is not available'));
    await vmOut(false);
    return;
  }
  vmDraw();
}
/* добавить к нему свой микрофон */
async function vmMic(on) {
  if (!on) {
    VM.o.mic = false;
    if (VM.ms) {
      VM.ms.getTracks().forEach(t => t.stop());
      VM.ms = null;
    }
    if (VM.mg) {
      try {
        VM.mg.disconnect();
      } catch (e) {}
      VM.mg = null;
    }
    vmDraw();
    return;
  }
  if (!VM.dst) {
    toast(tr('Turn on the device first'));
    return;
  }
  try {
    VM.ms = await micGet();
    const s = ctx.createMediaStreamSource(VM.ms);
    VM.mg = ctx.createGain();
    s.connect(VM.mg);
    VM.mg.connect(VM.dst);
    VM.o.mic = true;
    vmApply();
  } catch (e) {
    toast(tr('No access to the microphone. Allow it in the browser settings.'));
  }
  vmDraw();
}
async function vmDevs(askP) {
  let l = [];
  try {
    l = (await navigator.mediaDevices.enumerateDevices()).filter(
      d => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'
    );
    if (askP && !l.some(d => d.label)) {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach(t => t.stop());
      l = (await navigator.mediaDevices.enumerateDevices()).filter(
        d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications'
      );
    }
  } catch (e) {
    if (askP) toast(tr('No access to the microphone. Allow it in the browser settings.'));
  }
  VM.devs = l.filter(d => d.label);
  vmDraw();
}
/* кнопки саундпада: до 24 своих файлов, встроенных нет */
let PADS = [];
try {
  PADS = (JSON.parse(localStorage.getItem('voxelify-pads') || '[]') || []).filter(p => p && p.id).slice(0, 24);
} catch (e) {}
const padSave = () => {
    setTimeout(padRedraw);
    try {
      localStorage.setItem('voxelify-pads', JSON.stringify(PADS));
    } catch (e) {}
  },
  padMem = {};
/* добавить свой звук в саундпад */
async function padAdd(f) {
  if (!f) return;
  if (f.size > 2097152) {
    toast(tr('Sound is too large (max 2 MB)'));
    return;
  }
  if (PADS.length >= 24) {
    toast(tr('Up to 24 own sounds'));
    return;
  }
  if (!db) {
    toast(tr('Not enough space on the device'));
    return;
  }
  const id = Date.now().toString(36);
  try {
    const t = db.transaction('blobs', 'readwrite');
    t.objectStore('blobs').put(f, 'pad:' + id);
    await new Promise((r, n) => {
      t.oncomplete = r;
      t.onerror = n;
    });
  } catch (e) {
    toast(tr('Not enough space on the device'));
    return;
  }
  PADS.push({ id, n: f.name.replace(/\.[^.]+$/, '').slice(0, 24) });
  padSave();
  vmDraw();
}
/* удалить свой звук */
function padDel(id) {
  PADS = PADS.filter(p => p.id !== id);
  delete padMem[id];
  padSave();
  try {
    db.transaction('blobs', 'readwrite')
      .objectStore('blobs')
      .delete('pad:' + id);
  } catch (e) {}
  vmDraw();
}
vxDlg('vmd', 'Soundpad and virtual microphone', '');
/* окно «Саундпад и виртуальный микрофон» */
function vmDraw() {
  if (!$('vmd') || $('vmd').hidden) return;
  const o = VM.o,
    dv = VM.devs || [];
  $('vmdb').innerHTML =
    `<div class="vxpads">${PADS.map(p => `<span class="vxpw"><button class="vxpad own" data-padf="${p.id}">${ico('note')}<small>${esc(p.n)}</small></button><button class="g" data-padd="${p.id}" aria-label="${esc(tr('Delete'))}">${ico('x')}</button></span>`).join('')}${PADS.length < 24 ? `<button class="vxpad add" id="padadd">${ico('plus')}<small>${esc(tr('Own sound'))}</small></button>` : ''}</div><input type="file" id="padf" accept="audio/*" hidden>
 ${vxRg('vmg', 'Boost', 0, 200, 5, o.gain)}<div class="adcg">${vxSw('vmh', o.hear, 'Hear the pads myself')}${vxSw('vmc', o.call, 'Play into my calls', 'Friends in calls and in the room’s voice chat hear your music and pads together with your voice')}</div>
 <h4>${esc(tr('For Discord, games and streams'))}</h4><p class="hint">${esc(tr('A browser can’t create a microphone, so install a free virtual cable (for example VB-CABLE), choose it here, and choose “CABLE Output” as the microphone in the other app.'))}</p>
 <div class="rb wrap"><select id="vmdev" class="num txt" aria-label="${esc(tr('Device'))}"><option value="">${esc(tr('Choose a device'))}</option>${dv.map(d => `<option value="${esc(d.deviceId)}"${d.deviceId === o.dev ? ' selected' : ''}>${esc(d.label)}</option>`).join('')}</select><button class="tg" id="vmref">${esc(tr('Find devices'))}</button></div>
 <div class="adcg">${vxSw('vmo', o.out, 'Send the sound to this device')}${vxSw('vmm', o.mic, 'Add my microphone')}</div>${o.mic ? vxRg('vmmg', 'Microphone volume', 0, 200, 5, o.micg) : ''}
 <h4>${esc(tr('Interface clicks'))}</h4>${vxRg('uiv', 'Volume', 0, 150, 5, cfg.uiv)}${vxRg('uip', 'Pitch', -12, 12, 1, cfg.uip)}${vxRg('uil', 'Length', 40, 250, 10, cfg.uil)}<div class="adcg">${vxSw('uim', cfg.uim !== false, 'Silent while music plays')}</div><div class="rb wrap" id="uik">${['voxel', 'wood', 'stone', 'metal', 'soft', 'pixel', 'glass', 'off'].map(k => `<button class="tg${cfg.ui === k ? ' on' : ''}" data-uik="${k}">${esc(tr({ voxel: 'Voxel', wood: 'Wood', stone: 'Stone', metal: 'Metal', soft: 'Soft', pixel: 'Pixel', glass: 'Glass', off: 'Off' }[k]))}</button>`).join('')}</div>`;
  vmVals();
}
function vmVals() {
  for (const [k, v] of [
    ['vmg', VM.o.gain + '%'],
    ['vmmg', VM.o.micg + '%'],
    ['uiv', cfg.uiv + '%'],
    ['uip', (cfg.uip > 0 ? '+' : '') + cfg.uip],
    ['uil', cfg.uil + '%']
  ])
    if ($(k + 'v')) $(k + 'v').textContent = v;
}
/* открыть его */
function vmOpen() {
  hideAnim($('eqd'));
  showAnim($('vmd'));
  vmDraw();
  vmDevs(false);
}
$('vmgo').onclick = vmOpen;
$('vmdb').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const o = VM.o;
  if (b.dataset.padf) padPlay(b.dataset.padf);
  else if (b.dataset.padd) padDel(b.dataset.padd);
  else if (b.id === 'padadd') $('padf').click();
  else if (b.id === 'vmh') {
    o.hear = !o.hear;
    vmApply();
    vmSave();
    vmDraw();
  } else if (b.id === 'vmc') {
    o.call = !o.call;
    vmInit();
    vmApply();
    vmSave();
    vmDraw();
    if (o.call) toast(tr('Works from your next call or voice chat'));
  } else if (b.id === 'vmref') vmDevs(true);
  else if (b.id === 'vmo') vmOut(!o.out);
  else if (b.id === 'vmm') vmMic(!o.mic);
  else if (b.id === 'uim') {
    cfg.uim = cfg.uim === false;
    persist();
    vmDraw();
  } else if (b.dataset.uik) {
    cfg.ui = b.dataset.uik;
    persist();
    syncSet();
    vmDraw();
    if (cfg.ui !== 'off') uiPlay(true);
  }
});
$('vmdb').addEventListener('input', e => {
  const t = e.target,
    v = +t.value;
  if (t.id === 'vmg') {
    VM.o.gain = v;
    vmApply();
    vmSave();
  } else if (t.id === 'vmmg') {
    VM.o.micg = v;
    vmApply();
    vmSave();
  } else if (['uiv', 'uip', 'uil'].includes(t.id)) {
    cfg[t.id] = v;
    persist();
  }
  vmVals();
});
$('vmdb').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'padf') {
    padAdd(t.files[0]);
    t.value = '';
  } else if (t.id === 'vmdev') {
    VM.o.dev = t.value;
    vmSave();
    if (VM.o.out) {
      vmOut(false).then(() => t.value && vmOut(true));
    }
  } else if (['uiv', 'uip', 'uil'].includes(t.id)) uiPlay(true);
});

/* #щелчки интерфейса: блоки из разных материалов, настраиваются, молчат под музыку */
const uiPlay45 = uiPlay;
uiPlay = function (force) {
  const m = force && cfg.ui === 'off' ? 'voxel' : cfg.ui;
  if (m === 'off') return;
  if (!force && cfg.uim !== false && isPlaying()) return;
  if (m === 'custom') return uiPlay45(force);
  try {
    uctx = uctx || new (window.AudioContext || window.webkitAudioContext)();
    const go = () => {
      try {
        const t = uctx.currentTime + 0.008,
          q = (!force && isPlaying() ? 0.5 : 1) * Math.max(0, Math.min(1.5, (+cfg.uiv >= 0 ? +cfg.uiv : 100) / 100)),
          pk = Math.pow(2, (+cfg.uip || 0) / 12),
          lk = Math.max(0.4, Math.min(2.5, (+cfg.uil || 100) / 100)),
          f = PENT[Math.floor(Math.random() * PENT.length)];
        if (q <= 0) return;
        const note = (ty, f0, f1, d, v, at) => {
            const o = uctx.createOscillator(),
              g = uctx.createGain();
            d *= lk;
            o.type = ty;
            o.frequency.setValueAtTime(f0 * pk, t + at);
            o.frequency.exponentialRampToValueAtTime(Math.max(8, f1 * pk), t + at + d);
            g.gain.setValueAtTime(0.0001, t + at);
            g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * q), t + at + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, t + at + d);
            o.connect(g);
            g.connect(uctx.destination);
            o.start(t + at);
            o.stop(t + at + d + 0.02);
          },
          hit = (d, v, hp) => noiseBurst(t, d * lk, v * q, hp * pk);
        if (m === 'wood') {
          hit(0.028, 0.22, 700);
          note('triangle', 310, 190, 0.06, 0.22, 0);
          note('sine', 150, 95, 0.08, 0.18, 0.002);
        } else if (m === 'stone') {
          hit(0.05, 0.3, 1900);
          note('square', 120, 70, 0.05, 0.07, 0);
          note('sine', 210, 120, 0.05, 0.12, 0.004);
        } else if (m === 'metal') {
          hit(0.015, 0.16, 4200);
          for (const [r, v] of [
            [1, 0.07],
            [2.76, 0.05],
            [5.4, 0.03]
          ])
            note('sine', f * r, f * r * 0.995, 0.32 / Math.sqrt(r), v, 0);
        } else if (m === 'soft') note('sine', f * 0.75, f * 0.7, 0.09, 0.12, 0);
        else if (m === 'pixel') {
          note('square', f, f * 1.001, 0.045, 0.05, 0);
          note('square', f * 1.5, f * 1.501, 0.045, 0.05, 0.05);
          note('square', f * 2, f * 2.001, 0.07, 0.045, 0.1);
        } else if (m === 'glass') {
          hit(0.06, 0.35, 5500);
          for (let i = 0; i < 7; i++)
            note(
              'sine',
              2600 + Math.random() * 6400,
              1500 + Math.random() * 3000,
              0.08 + Math.random() * 0.2,
              0.03 + Math.random() * 0.03,
              Math.random() * 0.14
            );
        } else {
          note('square', f, f / 2, 0.07, 0.06, 0);
          note('triangle', f / 4, f / 8, 0.08, 0.16, 0.005);
        }
      } catch (e) {}
    };
    if (uctx.state === 'suspended') uctx.resume().then(go, go);
    else go();
  } catch (e) {}
};

/* #комнаты: панель диджея, голосование за трек, общий плейлист */
const tgHost = () => !!T && T.role === 'host',
  tgSend = m => {
    const p = T && T.peers.get(T.host);
    return p ? dcSend(p, m) : false;
  };
const DJF = { '': 'Normal', lp: 'Under water', hp: 'Phone' };
function djFilter(k) {
  if (!T) return;
  T.djf = DJF[k] ? k : '';
  graph();
  if (!ctx || !f2Graph()) return;
  const d = F2.dj,
    t = ctx.currentTime;
  d.type = T.djf === 'lp' ? 'lowpass' : T.djf === 'hp' ? 'highpass' : 'allpass';
  d.frequency.setTargetAtTime(T.djf === 'lp' ? 420 : T.djf === 'hp' ? 1500 : 1000, t, 0.08);
  d.Q.value = T.djf ? 1.1 : 0.7;
}
const djOk = () => !!T && (T.role === 'host' || !!T.djg);
function djHit(k) {
  if (!T) return;
  if (!djOk()) {
    toast(tr('The host has not opened the soundpad to guests'));
    return;
  }
  const n = Date.now();
  if (n - (T.djAt || 0) < 350) return;
  T.djAt = n;
  padHit(k, pnLinks.tg());
}
/* голосование: ведущий предлагает до 4 треков, у каждого один голос */
function vtPool() {
  const cur = queue[idx],
    out = [],
    seen = new Set(cur ? [String(cur.id)] : []),
    add = t => {
      if (t && out.length < 4 && !t.radio && !seen.has(String(t.id)) && t.name) {
        seen.add(String(t.id));
        out.push(t);
      }
    };
  cpPlayable()
    .slice(0, 2)
    .forEach(i => add(cpTrack(i)));
  uq.slice(0, 2).forEach(id => add(tracks.find(t => t.id === id)));
  const rest = queue.slice(idx + 1);
  (shuffle ? rest.sort(() => Math.random() - 0.5) : rest).slice(0, 4).forEach(add);
  tracks
    .slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, 8)
    .forEach(add);
  return out;
}
function vtStart(sec) {
  if (!tgHost() || T.vote) return;
  const l = vtPool();
  if (l.length < 2) {
    toast(tr('At least two tracks are needed for a vote'));
    return;
  }
  T.voteT = l;
  T.voteBy = new Map();
  T.vote = {
    o: l.map(t => ({ n: String(t.name).slice(0, 120), a: String(t.artist || '').slice(0, 80) })),
    c: l.map(() => 0),
    left: sec || 30
  };
  T.voteEnd = Date.now() + (sec || 30) * 1000;
  T.voteMine = -1;
  togAll({ t: 'vote', v: T.vote });
  clearTimeout(T.voteTm);
  T.voteTm = setTimeout(vtEnd, (sec || 30) * 1000);
  tgxDraw();
}
function vtTally() {
  T.vote.c = T.vote.o.map((_, i) => [...T.voteBy.values()].filter(x => x === i).length);
  togAll({ t: 'vt', c: T.vote.c });
  tgxDraw();
}
function vtCast(i) {
  if (!T || !T.vote || !T.vote.o[i]) return;
  T.voteMine = i;
  if (T.role === 'host') {
    T.voteBy.set('host', i);
    vtTally();
  } else {
    tgSend({ t: 'v', i });
    tgxDraw();
  }
}
function vtQueue(t) {
  if (typeof t.id === 'number' && tracks.some(x => x.id === t.id)) {
    uq = uq.filter(x => x !== t.id);
    uq.unshift(t.id);
    qChanged();
  } else {
    const j = queue.indexOf(t);
    if (j > idx) queue.splice(j, 1);
    queue.splice(idx + 1, 0, t);
    nextIdx = idx + 1;
    qChanged();
  }
}
function vtEnd() {
  if (!tgHost() || !T.vote) return;
  clearTimeout(T.voteTm);
  const c = T.vote.c,
    mx = Math.max(...c),
    best = c.map((v, i) => (v === mx ? i : -1)).filter(i => i >= 0),
    w = best[Math.floor(Math.random() * best.length)],
    t = T.voteT[w];
  T.vote = null;
  T.voteT = null;
  if (t) vtQueue(t);
  togAll({ t: 'vend', n: t ? String(t.name) : '' });
  const x = { from: 'Voxelify', col: '#8b5cf6', text: trf('Next: {name}', { name: t ? t.name : '—' }), ts: Date.now() };
  togChatAdd(x);
  togAll({ t: 'msg', m: x });
  tgxDraw();
}
setInterval(() => {
  if (tgHost() && T.autoV && !T.vote && T.voteTok !== tok && !a.paused && isFinite(a.duration)) {
    const r = a.duration - a.currentTime;
    if (r < 42 && r > 14) {
      T.voteTok = tok;
      vtStart(Math.max(10, Math.min(30, Math.floor(r - 8))));
    }
  }
  if (T && T.vote) {
    const e = document.getElementById('vtleft');
    if (e) e.textContent = Math.max(0, Math.ceil((T.voteEnd - Date.now()) / 1000));
  }
}, 1000);
/* общий плейлист: список у ведущего, у каждого трека видно, кто добавил */
let cpN = 0;
const CPMAX = 100;
function cpLoad() {
  let l = [];
  try {
    l = JSON.parse(localStorage.getItem('voxelify-cp') || '[]') || [];
  } catch (e) {}
  return l.filter(i => i && i.name && (i.src || i.lid)).slice(0, CPMAX);
}
const cpSave = () => {
  if (tgHost())
    try {
      localStorage.setItem(
        'voxelify-cp',
        JSON.stringify(
          T.cp
            .filter(i => i.src || i.lid)
            .map(({ k, name, artist, by, col, src, lid, dur }) => ({ k, name, artist, by, col, src, lid, dur }))
        )
      );
    } catch (e) {}
};
const cpPub = () => T.cp.map(i => ({ k: i.k, name: i.name, artist: i.artist, by: i.by, col: i.col, pid: i.pid || '' }));
const cpPush = () => {
  cpSave();
  togAll({ t: 'cp', l: cpPub() });
  tgxDraw();
};
const cpPlayable = () => (tgHost() && T.cp ? T.cp.filter(i => i.src || (i.lid && tracks.some(t => t.id === i.lid))) : []);
function cpTrack(i) {
  if (i.lid) {
    const t = tracks.find(x => x.id === i.lid);
    if (t) return t;
  }
  return i.src
    ? { id: 'cp:' + i.k, sg: 1, name: i.name, artist: i.artist, album: '', cover: null, stream: i.src, dur: i.dur || 0, size: 0 }
    : null;
}
/* добавить трек в общий плейлист комнаты */
function cpAdd(t) {
  if (!T || !t || t.radio) return;
  const src = t.stream && /^https:/.test(t.stream) ? t.stream : null,
    o = { name: String(t.name || '').slice(0, 200), artist: String(t.artist || '').slice(0, 200), dur: +t.dur || 0, src };
  if (T.role === 'host') {
    if (T.cp.length >= CPMAX) {
      toast(tr('The playlist is full'));
      return;
    }
    T.cp.push({
      ...o,
      k: 'h' + Date.now().toString(36) + cpN++,
      by: profName(),
      col: profPub().col,
      lid: !src && typeof t.id === 'number' ? t.id : null
    });
    cpPush();
  } else {
    if (!T.joined) return;
    const id = ++sugN;
    T.sugs = T.sugs || new Map();
    if (!src) T.sugs.set(id, t);
    tgSend({ t: 'cpadd', id, tr: o });
  }
  toast(trf('In the room playlist: {name}', { name: o.name }));
}
/* убрать трек из общего плейлиста */
function cpDel(k) {
  if (!T) return;
  if (T.role === 'host') {
    T.cp = T.cp.filter(i => i.k !== k);
    cpPush();
  } else tgSend({ t: 'cpdel', k });
}
/* поставить трек из общего плейлиста следующим */
function cpNext(k) {
  if (!tgHost()) return;
  const i = T.cp.find(x => x.k === k);
  if (!i) return;
  const t = cpTrack(i);
  if (t) {
    if (!queue.length || idx < 0) {
      queue = [t];
      play(0);
    } else {
      vtQueue(t);
      toast(trf('Playing next: {name}', { name: t.name }));
    }
    return;
  }
  const p = T.peers.get(i.pid);
  if (!p) {
    toast(tr('This person has left, the file can’t be received'));
    return;
  }
  T.sug = T.sug || [];
  T.sug.push({
    id: i.rid,
    pid: i.pid,
    from: i.by,
    tr: { name: i.name, artist: i.artist, cover: null, src: null, dur: i.dur },
    got: 0,
    want: 1
  });
  dcSend(p, { t: 'sgget', id: i.rid });
  togSugDraw();
}
function cpPlayAll() {
  const l = cpPlayable().map(cpTrack).filter(Boolean);
  if (!l.length) {
    toast(tr('The playlist is empty'));
    return;
  }
  queue = l;
  uq = [];
  play(0);
}
function cpAlbum() {
  const ids = cpPlayable()
    .filter(i => i.lid)
    .map(i => i.lid);
  if (!ids.length) {
    toast(tr('There are no tracks from your library here'));
    return;
  }
  const p = plNew(trf('Room {code}', { code: T.code }));
  if (!p) return;
  p.by = {};
  cpPlayable().forEach(i => {
    if (i.lid) {
      plAdd(p.id, i.lid);
      p.by[i.lid] = i.by;
    }
  });
  savePl();
  draw();
  toast(trf('Album saved: {name}', { name: p.name }));
}
/* язык обмена */
const togData2x = togData2;
togData2 = function (p, m) {
  if (!T) return false;
  const s = (v, n) => String(v || '').slice(0, n);
  if (T.role === 'host') {
    if (m.t === 'v' && p.ready) {
      const i = +m.i;
      if (T.vote && Number.isInteger(i) && T.vote.o[i]) {
        T.voteBy.set(p.id, i);
        vtTally();
      }
      return true;
    }
    if (m.t === 'cpadd' && p.ready && m.tr && typeof m.tr === 'object') {
      if (T.cp.length < CPMAX && T.cp.filter(i => i.pid === p.id).length < 30) {
        const src = typeof m.tr.src === 'string' && /^https:\/\//.test(m.tr.src) ? m.tr.src.slice(0, 600) : null,
          name = s(m.tr.name, 200);
        if (name) {
          T.cp.push({
            k: 'g' + Date.now().toString(36) + cpN++,
            name,
            artist: s(m.tr.artist, 200),
            dur: +m.tr.dur || 0,
            src,
            by: p.prof.name,
            col: p.prof.col,
            pid: p.id,
            rid: +m.id
          });
          cpPush();
          toast(trf('{name} added “{track}”', { name: p.prof.name, track: name }));
        }
      }
      return true;
    }
    if (m.t === 'cpdel' && p.ready) {
      const i = T.cp.find(x => x.k === m.k);
      if (i && i.pid === p.id) cpDel(i.k);
      return true;
    }
  } else {
    if (m.t === 'djg') {
      T.djg = !!m.v;
      tgxDraw();
      return true;
    }
    if (m.t === 'djf') {
      djFilter(String(m.k || ''));
      tgxDraw();
      return true;
    }
    if (m.t === 'vote') {
      const v = m.v || {},
        o = (Array.isArray(v.o) ? v.o : []).slice(0, 4).map(x => ({ n: s(x && x.n, 120), a: s(x && x.a, 80) }));
      if (o.length > 1) {
        T.vote = { o, c: o.map((_, i) => +(v.c || [])[i] || 0) };
        T.voteMine = -1;
        T.voteEnd = Date.now() + Math.min(60, +v.left || 30) * 1000;
        tgxDraw();
        if ($('tog').hidden) toast(tr('Vote for the next track in the room'));
      }
      return true;
    }
    if (m.t === 'vt') {
      if (T.vote) {
        T.vote.c = T.vote.o.map((_, i) => +(m.c || [])[i] || 0);
        tgxDraw();
      }
      return true;
    }
    if (m.t === 'vend') {
      T.vote = null;
      tgxDraw();
      return true;
    }
    if (m.t === 'cp') {
      T.cp = (Array.isArray(m.l) ? m.l : []).slice(0, CPMAX).map(i => ({
        k: s(i && i.k, 30),
        name: s(i && i.name, 200),
        artist: s(i && i.artist, 200),
        by: s(i && i.by, 20),
        col: /^#[0-9a-f]{6}$/i.test((i && i.col) || '') ? i.col : '#8b5cf6',
        pid: s(i && i.pid, 60)
      }));
      tgxDraw();
      return true;
    }
  }
  return togData2x(p, m);
};
const togData45 = togData;
togData = function (p, d) {
  const was = p && p.ready;
  togData45(p, d);
  if (tgHost() && p && p.ready && !was) {
    dcSend(p, { t: 'cp', l: cpPub() });
    dcSend(p, { t: 'djg', v: !!T.djg });
    if (T.djf) dcSend(p, { t: 'djf', k: T.djf });
    if (T.vote) dcSend(p, { t: 'vote', v: { ...T.vote, left: Math.ceil((T.voteEnd - Date.now()) / 1000) } });
    sxParty();
  }
};
/* внешний вид */
const togDraw45 = togDraw;
togDraw = function () {
  if (T && !T.cp) T.cp = T.role === 'host' ? cpLoad() : [];
  togDraw45();
  const c = $('tgchat');
  if (T && c && !$('tgx')) {
    c.previousElementSibling.insertAdjacentHTML('beforebegin', '<div id="tgx"></div>');
    tgxDraw();
  }
};
function tgxDraw() {
  const b = $('tgx');
  if (!b || !T) return;
  const h = T.role === 'host',
    v = T.vote,
    sum = v
      ? Math.max(
          1,
          v.c.reduce((x, y) => x + y, 0)
        )
      : 1,
    cp = T.cp || [],
    me = T.me;
  b.innerHTML =
    `<h3 class="sgh">${esc(tr('Vote for the next track'))}</h3>` +
    (v
      ? `<div class="vtl">${v.o.map((o, i) => `<button class="vto${T.voteMine === i ? ' on' : ''}" data-vt="${i}" style="--p:${Math.round((v.c[i] / sum) * 100)}%"><span><b>${esc(o.n)}</b><small>${esc(o.a)}</small></span><em>${v.c[i]}</em></button>`).join('')}</div><p class="hint"><b id="vtleft">${Math.max(0, Math.ceil((T.voteEnd - Date.now()) / 1000))}</b> ${esc(tr('seconds left'))}${h ? ` · <button class="lnk" data-vte="1">${esc(tr('Finish now'))}</button>` : ''}</p>`
      : h
        ? `<div class="rb wrap"><button class="tg" data-vts="1">${ico('vote')} ${esc(tr('Start a vote'))}</button><button class="tg${T.autoV ? ' on' : ''}" data-vta="1" aria-pressed="${!!T.autoV}">${esc(tr('Before every track'))}</button></div>`
        : `<p class="hint">${esc(tr('No vote right now.'))}</p>`) +
    `<h3 class="sgh">${esc(tr('Soundpad'))}</h3>${djOk() ? `<div class="vxpads sm">${padOwnBtns('data-dj')}</div>` : `<p class="hint">${esc(tr('The host has not opened the soundpad to guests'))}</p>`}${
      h
        ? `<div class="rb wrap">${Object.entries(DJF)
            .map(([k, n]) => `<button class="tg${(T.djf || '') === k ? ' on' : ''}" data-djf="${k}">${esc(tr(n))}</button>`)
            .join(
              ''
            )}<button class="tg${T.djg ? ' on' : ''}" data-djg="1" aria-pressed="${!!T.djg}">${esc(tr('Guests can use it'))}</button></div>`
        : ''
    }
 <h3 class="sgh">${esc(tr('Room playlist'))} · ${cp.length}</h3><div class="cpl">${cp.map(i => `<div class="cpi"><i style="background:${i.col}"></i><span><b>${esc(i.name)}</b><small>${esc([i.artist, trf('added by {name}', { name: i.by })].filter(Boolean).join(' · '))}</small></span>${h ? `<button class="g" data-cpn="${esc(i.k)}" aria-label="${esc(tr('Play next'))}">${ico('next')}</button>` : ''}${h || (i.pid && i.pid === me) ? `<button class="g" data-cpd="${esc(i.k)}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button>` : ''}</div>`).join('') || `<p class="hint">${esc(tr('Open a track’s menu and choose “Add to the room playlist”.'))}</p>`}</div><div class="rb wrap"><button class="tg" data-cpc="1">${ico('plus')} ${esc(tr('Add the current track'))}</button>${h && cp.length ? `<button class="tg" data-cpp="1">${ico('play')} ${esc(tr('Play the playlist'))}</button><button class="tg" data-cpa="1">${esc(tr('Save as an album'))}</button>` : ''}</div>`;
}
$('togb').addEventListener('click', e => {
  if (!T) return;
  const g = s => e.target.closest(s);
  let b;
  if ((b = g('[data-vt]'))) vtCast(+b.dataset.vt);
  else if (g('[data-vts]')) vtStart(30);
  else if (g('[data-vte]')) vtEnd();
  else if (g('[data-vta]')) {
    T.autoV = !T.autoV;
    tgxDraw();
  } else if ((b = g('[data-dj]'))) djHit(b.dataset.dj);
  else if ((b = g('[data-djf]')) && tgHost()) {
    djFilter(b.dataset.djf);
    togAll({ t: 'djf', k: T.djf });
    tgxDraw();
  } else if (g('[data-djg]') && tgHost()) {
    T.djg = !T.djg;
    togAll({ t: 'djg', v: T.djg });
    tgxDraw();
  } else if ((b = g('[data-cpn]'))) cpNext(b.dataset.cpn);
  else if ((b = g('[data-cpd]'))) cpDel(b.dataset.cpd);
  else if (g('[data-cpp]')) cpPlayAll();
  else if (g('[data-cpa]')) cpAlbum();
  else if (g('[data-cpc]')) {
    const t = queue[idx];
    if (!t || t.tg) {
      toast(tr('Play your own track first'));
      return;
    }
    cpAdd(t);
  }
});
const togLeave45 = togLeave;
togLeave = function (q) {
  const f = T && T.djf;
  if (T) {
    clearTimeout(T.voteTm);
  }
  togLeave45(q);
  if (f && F2.dj) {
    F2.dj.type = 'allpass';
  }
};
/* кто добавил трек: видно в сохранённом альбоме */
const rowH45 = rowH;
rowH = function (t, cur) {
  const h = rowH45(t, cur),
    p = tab === 'pl' && plById(plOpen),
    by = p && p.by && p.by[t.id];
  return by ? h.replace(/<\/small>/, ' · ' + esc(trf('added by {name}', { name: by })) + '</small>') : h;
};

/* #Voxelify Wrapped: неоновые карточки для соцсетей */
const WCF = { story: [1080, 1920, 'Story'], square: [1080, 1080, 'Square'], wide: [1200, 675, 'Wide'] },
  WCS = { neon: 'Neon', synth: 'Synthwave', holo: 'Hologram', gold: 'Black gold' };
let WC = { f: 'story', s: 'neon', name: true, art: true };
try {
  Object.assign(WC, JSON.parse(localStorage.getItem('voxelify-wc') || '{}'));
} catch (e) {}
if (!WCF[WC.f]) WC.f = 'story';
if (!WCS[WC.s]) WC.s = 'neon';
vxDlg(
  'wcd',
  'Voxelify Wrapped',
  `<canvas id="wcc" aria-label="Voxelify Wrapped"></canvas><div id="wcu"></div><div class="set-actions"><button class="cancel" id="wccopy"></button><button id="wcsave"></button><button id="wcshare"></button></div>`,
  1
);
const wcHue = () => hexHue(prof && prof.col && loggedIn() ? prof.col : AC);
/* рисует неоновую карточку со статистикой */
async function wcDraw() {
  const [W, H] = WCF[WC.f],
    c = $('wcc'),
    x = c.getContext('2d'),
    d = wrData(),
    R = drvRnd(7),
    st = WC.s,
    h = st === 'gold' ? 42 : st === 'synth' ? 300 : wcHue(),
    my = ++wcDraw.n;
  c.width = W;
  c.height = H;
  c.style.aspectRatio = W + '/' + H;
  const wide = W > H,
    sq = W === H,
    P = wide ? 64 : 84;
  const g = x.createLinearGradient(0, 0, W * 0.4, H);
  (st === 'gold'
    ? ['#0c0903', '#241a06', '#050302']
    : st === 'synth'
      ? ['#0b0428', '#4b1073', '#0a0318']
      : st === 'holo'
        ? ['#10243f', '#3b1f57', '#0b2b2b']
        : [`hsl(${h} 70% 12%)`, `hsl(${h + 30} 70% 18%)`, `hsl(${h - 20} 80% 4%)`]
  ).forEach((q, i) => g.addColorStop(i / 2, q));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const A1 = st === 'gold' ? '#ffd36e' : st === 'synth' ? '#ff4fd8' : st === 'holo' ? '#7df9ff' : `hsl(${h} 100% 68%)`,
    A2 = st === 'gold' ? '#b8860b' : st === 'synth' ? '#4fe3ff' : st === 'holo' ? '#ffb3f5' : `hsl(${h + 60} 100% 66%)`;
  if (st === 'synth') {
    const hz = H * 0.62,
      r = Math.min(W, H) * 0.3,
      sg = x.createLinearGradient(0, hz - r, 0, hz);
    sg.addColorStop(0, '#ffd76a');
    sg.addColorStop(1, '#ff2f92');
    x.globalAlpha = 0.4;
    x.fillStyle = sg;
    x.beginPath();
    x.arc(W * 0.72, hz, r, Math.PI, 0);
    x.fill();
    x.globalAlpha = 0.3;
    x.strokeStyle = A1;
    x.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      const y = hz + (H - hz) * Math.pow(k / 14, 2);
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
    }
    for (let k = -14; k < 15; k++) {
      x.beginPath();
      x.moveTo(W / 2 + k * W * 0.03, hz);
      x.lineTo(W / 2 + k * W * 0.2, H);
      x.stroke();
    }
    x.globalAlpha = 1;
  } else {
    x.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
      const cx = R() * W,
        cy = R() * H,
        rr = Math.max(W, H) * (0.2 + R() * 0.3),
        q = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      q.addColorStop(0, i % 2 ? A1 : A2);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.16;
      x.fillStyle = q;
      x.fillRect(0, 0, W, H);
    }
    x.globalAlpha = 1;
  }
  /* воксельный эквалайзер из часов дня */
  const mx = Math.max(1, ...ls.h),
    n = 24,
    bw = (W - P * 2) / n,
    bs = Math.min(bw * 0.82, H * 0.03),
    base = H - P * (wide ? 0.9 : 1.5),
    eqh = wide ? H * 0.3 : sq ? H * 0.2 : H * 0.17;
  for (let i = 0; i < n; i++) {
    const rows = Math.max(1, Math.round(((ls.h[i] / mx) * eqh) / (bs * 1.15)));
    for (let r = 0; r < rows; r++) {
      const k = r / Math.max(1, eqh / (bs * 1.15));
      x.globalAlpha = 0.35 + 0.6 * k;
      x.fillStyle = k > 0.6 ? A2 : A1;
      const X = P + i * bw,
        Y = base - r * bs * 1.15 - bs;
      x.fillRect(X, Y, bw * 0.82, bs);
      x.fillStyle = 'rgba(255,255,255,.28)';
      x.fillRect(X, Y, bw * 0.82, bs * 0.16);
      x.fillStyle = 'rgba(0,0,0,.25)';
      x.fillRect(X, Y + bs * 0.84, bw * 0.82, bs * 0.16);
    }
  }
  x.globalAlpha = 1;
  x.save();
  x.strokeStyle = A1;
  x.lineWidth = 5;
  x.shadowColor = A1;
  x.shadowBlur = 38;
  const f = P * 0.42;
  x.beginPath();
  x.roundRect ? x.roundRect(f, f, W - f * 2, H - f * 2, 46) : x.rect(f, f, W - f * 2, H - f * 2);
  x.stroke();
  x.restore();
  const T0 = (t, X, Y, s, w, col, al) => {
      x.font = `${w || 700} ${s}px ${WRF}`;
      x.fillStyle = col || '#fff';
      x.textAlign = al || 'left';
      x.fillText(t, X, Y);
      x.textAlign = 'left';
    },
    fit = (t, max) => {
      let q = String(t);
      while (q.length > 1 && x.measureText(q).width > max) q = q.slice(0, -2) + '…';
      return q;
    },
    glow = (t, X, Y, s, col) => {
      x.save();
      x.shadowColor = col;
      x.shadowBlur = s * 0.35;
      T0(t, X, Y, s, 900, '#fff');
      x.restore();
      T0(t, X, Y, s, 900, '#fff');
    };
  const top = d.top[0],
    min = d.min.toLocaleString(cfg.lang),
    colW = wide ? W * 0.46 : W - P * 2;
  let y = P + (wide ? 30 : 56);
  T0('VOXELIFY WRAPPED · ' + d.year, P, y, wide ? 24 : 34, 800, A1);
  if (WC.name && loggedIn() && prof.handle) {
    x.font = `600 ${wide ? 24 : 34}px ${WRF}`;
    T0('@' + prof.handle, W - P, y, wide ? 24 : 34, 600, 'rgba(255,255,255,.75)', 'right');
  }
  y += wide ? 98 : sq ? 140 : 230;
  const ms = wide ? 100 : sq ? 150 : 210;
  x.font = `900 ${ms}px ${WRF}`;
  glow(min, P, y, ms, A1);
  y += wide ? 42 : 72;
  T0(tr('minutes of music'), P, y, wide ? 26 : 42, 600, 'rgba(255,255,255,.8)');
  y += wide ? 44 : sq ? 64 : 92;
  T0(
    trf('{n} plays', { n: d.plays.toLocaleString(cfg.lang) }) + (d.part ? ' · ' + tr(d.part).toLowerCase() : ''),
    P,
    y,
    wide ? 24 : 38,
    600,
    A2
  );
  if (wide) {
    const X = W * 0.52;
    let yy = P + 60;
    if (top) {
      if (WC.art) await wrArt(x, top, X, yy, 150);
      if (my !== wcDraw.n) return;
      const tx = WC.art ? X + 172 : X;
      T0(tr('Your #1 track'), tx, yy + 32, 22, 600, 'rgba(255,255,255,.7)');
      x.font = `900 38px ${WRF}`;
      T0(fit(top.name, W - P - tx), tx, yy + 82, 38, 900);
      x.font = `600 24px ${WRF}`;
      T0(fit(top.artist || '', W - P - tx), tx, yy + 120, 24, 600, A1);
    }
    yy += 196;
    d.topA.slice(0, 3).forEach(([n2], i) => {
      x.font = `700 28px ${WRF}`;
      T0(fit(i + 1 + '. ' + n2, W - P - X), X, yy + i * 40, 28, 700, i ? 'rgba(255,255,255,.85)' : A2);
    });
  } else {
    y += sq ? 58 : 110;
    if (top) {
      const S = sq ? 190 : 330;
      if (WC.art) await wrArt(x, top, P, y, S);
      if (my !== wcDraw.n) return;
      const tx = WC.art ? P + S + 36 : P,
        yy = WC.art ? y + S * 0.3 : y + 40;
      T0(tr('Your #1 track'), tx, yy, sq ? 28 : 38, 600, 'rgba(255,255,255,.7)');
      x.font = `900 ${sq ? 46 : 62}px ${WRF}`;
      T0(fit(top.name, W - P - tx), tx, yy + (sq ? 58 : 82), sq ? 46 : 62, 900);
      x.font = `600 ${sq ? 30 : 42}px ${WRF}`;
      T0(fit(top.artist || '', W - P - tx), tx, yy + (sq ? 104 : 144), sq ? 30 : 42, 600, A1);
      y += WC.art ? S + (sq ? 44 : 90) : sq ? 150 : 210;
    }
    if (!sq) {
      T0(tr('Your favorite artists'), P, y, 38, 600, 'rgba(255,255,255,.7)');
      y += 66;
      d.topA.slice(0, 5).forEach(([n2], i) => {
        const s = i ? 46 : 60;
        x.font = `${i ? 700 : 900} ${s}px ${WRF}`;
        T0(fit(i + 1 + '. ' + n2, W - P * 2), P, y, s, i ? 700 : 900, i ? 'rgba(255,255,255,.88)' : A2);
        y += s * 1.35;
      });
    } else
      d.topA.slice(0, 3).forEach(([n2], i) => {
        x.font = `700 34px ${WRF}`;
        T0(fit(i + 1 + '. ' + n2, W - P * 2), P, y + i * 44, 34, 700, i ? 'rgba(255,255,255,.85)' : A2);
      });
  }
  T0('wisper-2010.github.io/Voxelify', W - P, H - P * 0.72, wide ? 18 : 26, 600, 'rgba(255,255,255,.55)', 'right');
}
wcDraw.n = 0;
function wcUI() {
  $('wcu').innerHTML = `<div class="rb wrap">${Object.entries(WCF)
    .map(([k, v]) => `<button class="tg${WC.f === k ? ' on' : ''}" data-wcf="${k}">${esc(tr(v[2]))}</button>`)
    .join('')}</div><div class="rb wrap">${Object.entries(WCS)
    .map(([k, n]) => `<button class="tg${WC.s === k ? ' on' : ''}" data-wcs="${k}">${esc(tr(n))}</button>`)
    .join(
      ''
    )}</div><div class="rb wrap"><button class="tg${WC.art ? ' on' : ''}" data-wco="art">${esc(tr('Cover art'))}</button><button class="tg${WC.name ? ' on' : ''}" data-wco="name">@${esc(prof.handle || 'username')}</button></div>`;
  $('wccopy').textContent = tr('Copy');
  $('wcsave').textContent = tr('Save image');
  $('wcshare').textContent = tr('Share');
  $('wcshare').hidden = !(navigator.canShare && navigator.share);
  wcDraw();
  try {
    localStorage.setItem('voxelify-wc', JSON.stringify(WC));
  } catch (e) {}
}
/* открыть неоновую карточку */
function wcOpen() {
  if (wrData().plays < 3) {
    toast(tr('Listen to a few more tracks: your year in music needs at least 3 plays.'));
    return;
  }
  $('wr').hidden = true;
  hideAnim($('prof'));
  showAnim($('wcd'));
  wcUI();
}
$('wcu').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.wcf) WC.f = b.dataset.wcf;
  else if (b.dataset.wcs) WC.s = b.dataset.wcs;
  else if (b.dataset.wco) WC[b.dataset.wco] = !WC[b.dataset.wco];
  wcUI();
};
const wcBlob = () => new Promise(r => $('wcc').toBlob(r, 'image/png')),
  wcName = () => `voxelify-wrapped-${new Date().getFullYear()}-${WC.f}.png`;
$('wcsave').onclick = async () => {
  const u = URL.createObjectURL(await wcBlob()),
    el = document.createElement('a');
  el.href = u;
  el.download = wcName();
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
};
$('wccopy').onclick = async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': wcBlob() })]);
    toast(tr('Copied'));
  } catch (e) {
    toast(tr('Couldn’t copy. Save the picture instead.'));
  }
};
$('wcshare').onclick = async () => {
  try {
    const f = new File([await wcBlob()], wcName(), { type: 'image/png' });
    if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Voxelify Wrapped' });
    else $('wcsave').click();
  } catch (e) {}
};

/* #виджет для OBS: obs.html соединяется с этой страницей напрямую (WebRTC) и получает трек и спектр */
var OBS = { ws: null, pcs: new Map(), on: false, code: '', st: 'card', sz: 100, viz: true, tm: 0, state: '' };
try {
  Object.assign(OBS, JSON.parse(localStorage.getItem('voxelify-obs') || '{}'), { ws: null, pcs: new Map(), tm: 0, state: '' });
} catch (e) {}
if (!/^[a-z0-9]{16}$/.test(OBS.code)) OBS.code = '';
const obsSave = () => {
  try {
    localStorage.setItem('voxelify-obs', JSON.stringify({ on: OBS.on, code: OBS.code, st: OBS.st, sz: OBS.sz, viz: OBS.viz }));
  } catch (e) {}
};
const obsCode = () => {
  const r = crypto.getRandomValues(new Uint8Array(16));
  return [...r].map(v => 'abcdefghijklmnopqrstuvwxyz0123456789'[v % 36]).join('');
};
const obsUrl = () =>
  location.origin +
  location.pathname.replace(/[^/]*$/, '') +
  'obs.html#' +
  OBS.code +
  '&st=' +
  OBS.st +
  '&sz=' +
  OBS.sz +
  (OBS.viz ? '' : '&viz=0');
function obsNow() {
  const t = queue[idx],
    el = radioFb ? ra : a;
  return {
    t: 'now',
    name: t ? String(t.name || '') : '',
    artist: t ? String(t.artist || '') : '',
    cover: t && t.cover && t.cover.length < 90000 ? t.cover : '',
    play: isPlaying(),
    pos: t && t.radio ? 0 : el.currentTime || 0,
    dur: t && t.radio ? 0 : (isFinite(el.duration) ? el.duration : t && t.dur) || 0,
    col: AC,
    hue: hexHue(AC),
    rate: el.playbackRate || 1
  };
}
const obsAll = m => {
  const s = JSON.stringify(m);
  OBS.pcs.forEach(p => {
    if (p.dc && p.dc.readyState === 'open' && p.dc.bufferedAmount < 200000)
      try {
        p.dc.send(s);
      } catch (e) {}
  });
};
const obsLive = () => [...OBS.pcs.values()].some(p => p.dc && p.dc.readyState === 'open');
/* свежие данные для OBS */
function obsTick() {
  if (!OBS.viz || !an || a.paused || !obsLive()) return;
  const d = new Uint8Array(an.frequencyBinCount);
  an.getByteFrequencyData(d);
  const n = 28,
    o = [];
  for (let i = 0; i < n; i++) o.push(d[Math.floor((i * d.length * 0.72) / n)]);
  obsAll({ t: 'v', d: o });
}
function obsDrop(id) {
  const p = OBS.pcs.get(id);
  if (!p) return;
  OBS.pcs.delete(id);
  try {
    p.pc.close();
  } catch (e) {}
  obsDraw();
}
async function obsMsg(m) {
  const src = String(m.src || ''),
    pl = m.payload || {},
    send = (ty, p) => {
      try {
        OBS.ws.send(JSON.stringify({ type: ty, payload: p, dst: src }));
      } catch (e) {}
    };
  if (m.type === 'OFFER' && pl.sdp) {
    if (OBS.pcs.size >= 6) obsDrop(OBS.pcs.keys().next().value);
    obsDrop(src);
    const pc = new RTCPeerConnection({ iceServers: ICE }),
      p = { pc, dc: null, cand: [] };
    OBS.pcs.set(src, p);
    pc.onicecandidate = e => {
      if (e.candidate) send('CANDIDATE', { candidate: e.candidate.toJSON(), type: 'data', connectionId: 'obs' });
    };
    pc.onconnectionstatechange = () => {
      if (/failed|closed|disconnected/.test(pc.connectionState)) obsDrop(src);
    };
    pc.ondatachannel = e => {
      p.dc = e.channel;
      p.dc.onopen = () => {
        obsAll(obsNow());
        obsDraw();
      };
      p.dc.onclose = () => obsDrop(src);
    };
    await pc.setRemoteDescription(pl.sdp);
    p.cand.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {}));
    await pc.setLocalDescription(await pc.createAnswer());
    send('ANSWER', { sdp: sdpOf(pc.localDescription), type: 'data', connectionId: 'obs', ...PJX });
  } else if (m.type === 'CANDIDATE' && pl.candidate) {
    const p = OBS.pcs.get(src);
    if (!p) return;
    p.pc.remoteDescription ? p.pc.addIceCandidate(pl.candidate).catch(() => {}) : p.cand.push(pl.candidate);
  }
}
/* начать отдавать «сейчас играет» в OBS */
function obsStart() {
  if (!OBS.on || OBS.ws) return;
  if (!OBS.code) OBS.code = obsCode();
  obsSave();
  OBS.state = 'wait';
  let ws;
  try {
    ws = new WebSocket(
      (window.VX_SIG || SIG) + '&id=voxelify-obs-' + OBS.code + '&token=' + Math.random().toString(36).slice(2) + '&version=1.5.4'
    );
  } catch (e) {
    return;
  }
  OBS.ws = ws;
  ws.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (m.type === 'OPEN') {
      OBS.state = 'ok';
      ws._hb = setInterval(() => {
        if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}');
      }, 5000);
      obsDraw();
    } else if (m.type === 'ID-TAKEN') {
      OBS.state = 'taken';
      obsDraw();
    } else obsMsg(m).catch(() => {});
  };
  ws.onclose = () => {
    clearInterval(ws._hb);
    if (OBS.ws === ws) {
      OBS.ws = null;
      if (OBS.on) setTimeout(obsStart, OBS.state === 'taken' ? 20000 : 6000);
      if (OBS.state !== 'taken') OBS.state = '';
      obsDraw();
    }
  };
  if (!OBS.tm) OBS.tm = setInterval(obsTick, 50);
}
function obsStop() {
  OBS.on = false;
  obsSave();
  clearInterval(OBS.tm);
  OBS.tm = 0;
  const w = OBS.ws;
  OBS.ws = null;
  OBS.state = '';
  try {
    w && clearInterval(w._hb);
    w && w.close();
  } catch (e) {}
  [...OBS.pcs.keys()].forEach(obsDrop);
  obsDraw();
}
['play', 'pause', 'seeked', 'loadedmetadata', 'ratechange'].forEach(ev =>
  a.addEventListener(ev, () => {
    if (obsLive()) setTimeout(() => obsAll(obsNow()), 60);
  })
);
['play', 'pause'].forEach(ev =>
  ra.addEventListener(ev, () => {
    if (obsLive()) setTimeout(() => obsAll(obsNow()), 60);
  })
);
setInterval(() => {
  if (obsLive()) obsAll(obsNow());
}, 5000);
vxDlg('obd', 'OBS widget', '');
function obsDraw() {
  if ($('obd').hidden) return;
  const live = [...OBS.pcs.values()].filter(p => p.dc && p.dc.readyState === 'open').length;
  $('obdb').innerHTML =
    `<p class="hint">${esc(tr('A transparent panel with the current track for a stream. In OBS: Sources → Browser → paste the link, width 620, height 180.'))}</p><div class="adcg">${vxSw('obon', OBS.on, 'Widget', !OBS.on ? '' : OBS.state === 'taken' ? 'Voxelify is open in another tab with the widget on' : live ? 'OBS is connected' : OBS.state === 'ok' ? 'Waiting for OBS' : 'Connecting…')}</div>${
      OBS.on
        ? `<div class="rb"><input type="text" class="num txt" id="obu" readonly value="${esc(obsUrl())}"><button class="tg" id="obc">${ico('copy')} ${esc(tr('Copy'))}</button></div>
 <div class="rb wrap">${[
   ['card', 'Card'],
   ['bar', 'Bar'],
   ['mini', 'Only text']
 ]
   .map(([k, n]) => `<button class="tg${OBS.st === k ? ' on' : ''}" data-obst="${k}">${esc(tr(n))}</button>`)
   .join(
     ''
   )}<button class="tg${OBS.viz ? ' on' : ''}" id="obv">${esc(tr('Visualizer'))}</button></div>${vxRg('obz', 'Size', 50, 200, 10, OBS.sz)}<div class="rb wrap"><button class="tg" id="obnew">${esc(tr('New link'))}</button></div><p class="hint">${esc(tr('Anyone with this link sees what you play. After changing the look, copy the link again. Keep Voxelify open while you stream.'))}</p>`
        : ''
    }`;
  if ($('obzv')) $('obzv').textContent = OBS.sz + '%';
}
function obsOpen() {
  hideAnim($('prof'));
  showAnim($('obd'));
  obsDraw();
}
$('obdb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'obon') {
    if (OBS.on) obsStop();
    else {
      OBS.on = true;
      graph();
      obsStart();
      obsDraw();
    }
  } else if (b.id === 'obc') {
    try {
      await navigator.clipboard.writeText(obsUrl());
      toast(tr('Link copied'));
    } catch (x) {
      $('obu').select();
    }
  } else if (b.dataset.obst) {
    OBS.st = b.dataset.obst;
    obsSave();
    obsDraw();
  } else if (b.id === 'obv') {
    OBS.viz = !OBS.viz;
    obsSave();
    obsDraw();
  } else if (b.id === 'obnew') {
    const w = OBS.ws;
    OBS.ws = null;
    try {
      clearInterval(w._hb);
      w.close();
    } catch (x) {}
    [...OBS.pcs.keys()].forEach(obsDrop);
    OBS.code = obsCode();
    obsSave();
    obsStart();
    obsDraw();
  }
});
$('obdb').addEventListener('input', e => {
  if (e.target.id === 'obz') {
    OBS.sz = +e.target.value;
    obsSave();
    $('obzv').textContent = OBS.sz + '%';
    $('obu').value = obsUrl();
  }
});
if (OBS.on) setTimeout(obsStart, 2500);
$('hubwc').onclick = wcOpen;
$('hubobs').onclick = obsOpen;

/* #импорт списка текстом: каждая строка ищется в библиотеке, потом в Audius, потом в Internet Archive */
var IM = { rows: [], run: 0, busy: false, safe: false };
async function imIaFetch(q) {
  const r = await net(
    'https://archive.org/advancedsearch.php?q=' +
      encodeURIComponent(`(title:(${q}) OR creator:(${q})) AND mediatype:audio`) +
      '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=licenseurl&rows=25&output=json&sort[]=' +
      encodeURIComponent('downloads desc')
  );
  return ((await r.json()).response.docs || []).filter(x => !IM.safe || (iaL(x) || {}).ok);
}
const IMMAX = 150;
function imCsv(l) {
  const o = [];
  let c = '',
    q = false;
  for (let i = 0; i < l.length; i++) {
    const h = l[i];
    if (q) {
      if (h === '"') {
        if (l[i + 1] === '"') {
          c += '"';
          i++;
        } else q = false;
      } else c += h;
    } else if (h === '"') q = true;
    else if (h === ',' || h === ';') {
      o.push(c);
      c = '';
    } else c += h;
  }
  o.push(c);
  return o.map(x => x.trim());
}
/* список песен из текста или таблицы: в строки «исполнитель, название» */
function imParse(txt) {
  const L = String(txt || '')
      .replace(/^﻿/, '')
      .split(/\r?\n/)
      .map(x => x.trim())
      .filter(Boolean),
    out = [];
  if (!L.length) return out;
  const hd = imCsv(L[0]).map(x => x.toLowerCase()),
    ti = hd.findIndex(x => /^(track name|title|track|song|name|название|трек)$/.test(x)),
    ai = hd.findIndex(x => /^(artist name\(s\)|artist|artists|artist name|исполнитель|артист)$/.test(x));
  if (hd.length > 1 && ti >= 0) {
    for (const l of L.slice(1)) {
      const c = imCsv(l);
      if (c[ti]) out.push({ t: c[ti], a: ai >= 0 ? c[ai] || '' : '' });
    }
  } else
    for (let l of L) {
      if (/^#|^https?:\/\/\S+$/i.test(l)) continue;
      l = l
        .replace(/^\s*(\d{1,3}[.)\]:]|[-•*–—])\s+/, '')
        .replace(/\s*[\[(]?\b\d{1,2}:\d{2}(:\d{2})?\b[\])]?\s*$/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (l.length < 2) continue;
      const m = l.match(/^(.+?)\s+[-–—]\s+(.+)$/) || l.match(/^(.+?)\t+(.+)$/),
        by = !m && l.match(/^(.+?)\s+by\s+(.+)$/i);
      out.push(m ? { a: m[1].trim(), t: m[2].trim() } : by ? { t: by[1].trim(), a: by[2].trim() } : { t: l, a: '' });
    }
  return out.map(r => ({ t: r.t.slice(0, 160), a: r.a.slice(0, 120) })).slice(0, IMMAX);
}
const imTok = s =>
  norm(String(s || '').replace(/\((feat|ft)[^)]*\)|\b(feat|ft)\.?\s.*$/gi, ' '))
    .replace(/\b(official|audio|video|lyrics?|hd|hq|remaster(ed)?|music)\b/g, ' ')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
/* насколько похожи два названия (от 0 до 1) */
const imSim = (x, y) => {
  const A = imTok(x),
    B = new Set(imTok(y));
  if (!A.length || !B.size) return 0;
  const n = A.filter(t => B.has(t)).length;
  return (n / A.length) * 0.7 + (n / Math.max(A.length, B.size)) * 0.3;
};
function imScore(r, t, a0) {
  let s;
  if (r.a)
    s = Math.max(imSim(r.t, t) * 0.6 + imSim(r.a, a0) * 0.4, imSim(r.t, a0 + ' ' + t) * 0.5 + imSim(r.a, a0 + ' ' + t) * 0.4);
  else s = imSim(r.t, t + ' ' + a0) * 0.9 + (imSim(r.t, t) > 0.8 ? 0.1 : 0);
  const V = /\b(remix|cover|karaoke|live|nightcore|slowed|instrumental|mashup|ремикс|кавер)\b/i;
  if (V.test(t) && !V.test(r.t)) s -= 0.3;
  return Math.max(0, Math.min(1, s));
}
async function imIa(r) {
  const q = [...imTok(r.t), ...imTok(r.a)].join(' ');
  if (!q) return null;
  const d = (await imIaFetch(q)).slice(0, 2);
  let best = null;
  for (const x of d) {
    try {
      const m = await (await net('https://archive.org/metadata/' + encodeURIComponent(x.identifier))).json(),
        cr = [].concat(x.creator || []).join(', ');
      for (const f of (m.files || []).filter(f => /\.mp3$/i.test(f.name)).slice(0, 60)) {
        const ti =
            f.title ||
            f.name
              .replace(/\.[^.]+$/, '')
              .replace(/^\d+[\s._-]+/, '')
              .replace(/_/g, ' '),
          s = imScore(r, ti, f.artist || f.creator || cr);
        if (!best || s > best.s)
          best = {
            s,
            ti,
            ar: f.artist || f.creator || cr,
            url:
              'https://archive.org/download/' +
              encodeURIComponent(x.identifier) +
              '/' +
              f.name.split('/').map(encodeURIComponent).join('/'),
            lic: iaL(x),
            id: x.identifier,
            size: +f.size || 0
          };
      }
    } catch (e) {}
  }
  return best;
}
/* найти песню в интернете */
async function imFind(r) {
  let b = null;
  for (const t of tracks) {
    const s = imScore(r, t.name, t.artist || '');
    if (s > 0.8 && (!b || s > b.s)) b = { s, k: 'lib', lib: t.id, ti: t.name, ar: t.artist || '' };
  }
  if (b) return b;
  try {
    let l = await auFetch([r.a, r.t].filter(Boolean).join(' '));
    if (IM.safe)
      l = l.filter(x => {
        const q = auLic(x);
        return q && q.ok;
      });
    for (const x of l) {
      const s = imScore(r, x.title || '', (x.user && x.user.name) || '');
      if (!b || s > b.s) b = { s, k: 'au', x, ti: x.title || '', ar: (x.user && x.user.name) || '' };
    }
  } catch (e) {
    if (offline()) throw e;
  }
  if (!b || b.s < 0.74) {
    try {
      const i = await imIa(r);
      if (i && (!b || i.s > b.s + 0.05)) b = { ...i, k: 'ia' };
    } catch (e) {}
  }
  return b && b.s >= 0.5 ? b : null;
}
vxDlg('imd', 'Import a list', '', 1);
function imDraw() {
  const B = $('imdb'),
    R = IM.rows;
  if (!R.length) {
    B.innerHTML = `<p class="hint">${esc(tr('Paste a list: one track per line, “Artist - Title”. Text files and CSV exports work too. Each track is searched in your library, Audius and the Internet Archive.'))}</p><textarea id="imt" rows="9" class="num txt" placeholder="Artist - Title&#10;Artist - Title" spellcheck="false"></textarea><input type="file" id="imf" accept=".txt,.csv,.tsv,text/plain,text/csv" hidden><div class="rb wrap"><button class="tg" id="imo">${esc(tr('Choose a file'))}</button><button class="tg${IM.safe ? ' on' : ''}" id="ims" aria-pressed="${IM.safe}">${esc(tr('Only music free to reuse'))}</button></div><div class="set-actions"><button id="imgo">${esc(tr('Find the music'))}</button></div><p class="hint">${esc(tr('These catalogs hold independent and free music, so songs of big labels will mostly not be found.'))}</p>`;
    return;
  }
  const done = R.filter(r => r.st).length,
    ok = R.filter(r => r.m).length,
    sel = R.filter(r => r.m && r.on).length;
  B.innerHTML = `<p class="hint">${esc(trf('Checked {d} of {n}, found {f}', { d: done, n: R.length, f: ok }))}</p><div class="imp"><i style="width:${Math.round((done / R.length) * 100)}%"></i></div><div class="iml">${R.map((r, i) => `<button class="imr${r.m && r.on ? ' on' : ''}" data-im="${i}"${r.m ? '' : ' disabled'}><em>${r.m ? (r.on ? ico('check') : '') : r.st ? '×' : '…'}</em><span><b>${esc([r.a, r.t].filter(Boolean).join(' - '))}</b><small>${r.m ? esc([r.m.ar, r.m.ti].filter(Boolean).join(' - ')) + ' · ' + esc(r.m.k === 'lib' ? tr('In your library') : r.m.k === 'au' ? 'Audius' : 'Internet Archive') + (r.m.s < 0.74 ? ' · ' + esc(tr('maybe')) : '') : r.st ? esc(tr('Not found')) : esc(tr('Searching…'))}</small></span></button>`).join('')}</div><input type="text" id="imn" class="num txt" maxlength="60" value="${esc(IM.name || '')}" placeholder="${esc(tr('Album name'))}" aria-label="${esc(tr('Album name'))}"><div class="set-actions"><button class="cancel" id="imback">${esc(tr(IM.busy ? 'Stop' : 'Back'))}</button><button class="tg" id="imlisten"${sel ? '' : ' disabled'}>${esc(tr('Listen'))}</button><button id="imsave"${sel && !IM.busy ? '' : ' disabled'}>${esc(trf('Save an album ({n})', { n: sel }))}</button></div>`;
}
/* пройти весь список по очереди */
async function imRun(txt) {
  const l = imParse(txt);
  if (!l.length) {
    toast(tr('No tracks in this text'));
    return;
  }
  if (offline()) {
    toast(tr('No internet'));
    return;
  }
  IM.rows = l.map(r => ({ ...r, st: 0, m: null, on: false }));
  IM.name = IM.name || tr('Imported list');
  IM.busy = true;
  const my = ++IM.run;
  imDraw();
  let p = 0;
  const work = async () => {
    while (my === IM.run && p < IM.rows.length) {
      const r = IM.rows[p++];
      try {
        r.m = await imFind(r);
      } catch (e) {}
      if (my !== IM.run) return;
      r.st = 1;
      r.on = !!r.m && r.m.s >= 0.74;
      const t = $('imdb').querySelector('.iml'),
        y = t ? t.scrollTop : 0,
        ae = document.activeElement && document.activeElement.id === 'imn';
      if (!ae) {
        imDraw();
        const q = $('imdb').querySelector('.iml');
        if (q) q.scrollTop = y;
      }
    }
  };
  await Promise.all([work(), work(), work()]);
  if (my === IM.run) {
    IM.busy = false;
    imDraw();
    const f = IM.rows.filter(r => r.m).length;
    toast(trf('Found {f} of {n}', { f, n: IM.rows.length }));
  }
}
async function imTrackId(m) {
  if (m.k === 'lib') return m.lib;
  if (m.k === 'au') {
    const ex = tracks.find(t => t.auid === m.x.id);
    return ex ? ex.id : await saveRemote(auTrack(m.x), false);
  }
  const ex = tracks.find(t => t.srcu === m.url);
  if (ex) return ex.id;
  const b = await (await net(m.url, 90000)).blob();
  if (!b.size || b.size > 120 * 1048576) throw new Error('size');
  const ti = m.ti.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'track',
    meta = { name: ti, fn: ti + '.mp3', size: b.size, added: Date.now(), srcu: m.url };
  if (m.ar) meta.artist = String(m.ar).slice(0, 120);
  if (m.lic)
    meta.lic = { code: m.lic.code, name: m.lic.name, url: m.lic.url, ok: m.lic.ok, src: 'https://archive.org/details/' + m.id };
  const id = await putRaw(meta, new File([b], meta.fn, { type: 'audio/mpeg' }));
  await refresh();
  return id;
}
/* сохранить найденное в плейлист */
async function imSave() {
  const L = IM.rows.filter(r => r.m && r.on);
  if (!L.length || IM.busy) return;
  const p = plNew(($('imn').value || '').trim() || tr('Imported list'));
  if (!p) return;
  IM.busy = true;
  imDraw();
  const my = ++IM.run;
  let n = 0,
    i = 0;
  for (const r of L) {
    if (my !== IM.run) break;
    i++;
    toast(trf('Downloading {i} of {n}…', { i, n: L.length }));
    try {
      const id = await imTrackId(r.m);
      if (id != null && plAdd(p.id, id)) n++;
    } catch (e) {}
  }
  IM.busy = false;
  savePl();
  await refresh();
  if (my === IM.run) {
    IM.rows = [];
    IM.name = '';
    vxHide('imd');
  }
  toast(trf('Album saved: {name}', { name: p.name }) + ` (${n}/${L.length})`);
}
function imListen() {
  const q = IM.rows
    .filter(r => r.m && r.on)
    .map((r, i) => {
      const m = r.m;
      return m.k === 'lib'
        ? tracks.find(t => t.id === m.lib)
        : m.k === 'au'
          ? auTrack(m.x)
          : { id: 'ia:' + m.url, name: m.ti, artist: m.ar || '', album: '', cover: null, stream: m.url, dur: 0, size: 0, sg: 1 };
    })
    .filter(Boolean);
  if (q.length) {
    queue = q;
    uq = [];
    play(0);
  }
}
function imOpen() {
  showAnim($('imd'));
  imDraw();
}
$('imdb').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'imgo') imRun($('imt').value);
  else if (b.id === 'imo') $('imf').click();
  else if (b.id === 'ims') {
    IM.safe = !IM.safe;
    b.classList.toggle('on', IM.safe);
    b.setAttribute('aria-pressed', IM.safe);
  } else if (b.dataset.im) {
    const r = IM.rows[+b.dataset.im];
    if (r && r.m) {
      r.on = !r.on;
      const t = $('imdb').querySelector('.iml'),
        y = t.scrollTop;
      IM.name = $('imn').value;
      imDraw();
      $('imdb').querySelector('.iml').scrollTop = y;
    }
  } else if (b.id === 'imback') {
    IM.run++;
    if (IM.busy) {
      IM.busy = false;
      IM.rows.forEach(r => {
        if (!r.st) r.st = 1;
      });
      imDraw();
    } else {
      IM.rows = [];
      imDraw();
    }
  } else if (b.id === 'imsave') {
    IM.name = $('imn').value;
    imSave();
  } else if (b.id === 'imlisten') imListen();
});
$('imdb').addEventListener('change', async e => {
  if (e.target.id !== 'imf') return;
  const f = e.target.files[0];
  if (!f) return;
  if (f.size > 2097152) {
    toast(tr('This file is too large'));
    return;
  }
  IM.name = f.name.replace(/\.[^.]+$/, '').slice(0, 60);
  imRun(await f.text());
});
const drawPl45 = drawPl;
drawPl = function () {
  drawPl45();
  const b = $('plimp');
  if (b && !$('plimt'))
    b.insertAdjacentHTML('afterend', `<button class="plimp" id="plimt">${ico('edit')} ${esc(tr('Import a list'))}</button>`);
};
document.addEventListener('click', e => {
  if (e.target.closest('#plimt')) imOpen();
});

/* #копии настроек и плейлистов в облаке (сжатый JSON), читает только владелец */
var CLB = { busy: false, tm: 0, list: null };
const cbkMeta = () => {
    try {
      return JSON.parse(localStorage.getItem('voxelify-cbk') || 'null');
    } catch (e) {
      return null;
    }
  },
  cbkDev = (() => {
    try {
      let d = localStorage.getItem('voxelify-cbkd');
      if (!/^[a-z0-9]{6}$/.test(d || '')) {
        d = obsCode().slice(0, 6);
        localStorage.setItem('voxelify-cbkd', d);
      }
      return d;
    } catch (e) {
      return 'device';
    }
  })();
const fpOf = t => [t.name || '', t.artist || '', t.size || 0, t.auid || '', t.srcu || ''];
function cbkData() {
  const by = new Map(tracks.map(t => [t.id, t])),
    f = id => {
      const t = by.get(id);
      return t ? fpOf(t) : null;
    },
    R = (k, d) => {
      try {
        return JSON.parse(localStorage.getItem(k) || 'null') || d;
      } catch (e) {
        return d;
      }
    };
  return {
    v: 1,
    app: 'voxelify',
    cfg: { ...lookSave() },
    favs: [...favs].map(f).filter(Boolean).slice(0, 5000),
    pls: pls.map(p => ({ name: p.name, artist: p.artist || '', t: p.ids.map(f).filter(Boolean).slice(0, 3000) })),
    lh: Object.entries(lh)
      .map(([id, h]) => {
        const q = f(+id);
        return q ? [q, h.n, h.l] : null;
      })
      .filter(Boolean)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 2000),
    ls: { sec: ls.sec, h: ls.h, since: ls.since },
    fxp: FXP,
    radio: rFav.slice(0, 200),
    eggs: eggDev,
    sx: sxDev,
    bdg,
    cp: R('voxelify-cp', [])
  };
}
/* упаковать настройки и плейлисты для облака */
async function cbkPack(s) {
  if (window.CompressionStream) {
    const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let o = '';
    for (let i = 0; i < b.length; i += 32768) o += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    return 'g:' + btoa(o);
  }
  return 'j:' + s;
}
/* распаковать обратно */
async function cbkUnpack(s) {
  if (s.startsWith('j:')) return JSON.parse(s.slice(2));
  const b = Uint8Array.from(atob(s.slice(2)), c => c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
const cbkHash = s => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h + ':' + s.length;
};
const cbkCan = () => !!(FB && myUid() && FB.auth.currentUser && FB.auth.currentUser.uid === myUid()),
  cbkCol = () => FB.db.collection('backup').doc(myUid()).collection('s');
const cbkName = () =>
  /Android/i.test(navigator.userAgent)
    ? 'Android'
    : /iPhone|iPad/i.test(navigator.userAgent)
      ? 'iPhone'
      : /Windows/i.test(navigator.userAgent)
        ? 'Windows'
        : /Mac/i.test(navigator.userAgent)
          ? 'Mac'
          : 'Linux';
async function cbkNow(manual) {
  if (CLB.busy) return;
  if (!cbkCan()) {
    if (manual) toast(tr('Sign in with Google or e-mail first'));
    return;
  }
  const m = cbkMeta();
  if (!manual) {
    if (cfg.cbk === false || !m || m.u !== myUid()) return;
    if (!tracks.length && !pls.length && !favs.size) return;
    if (Date.now() - (m.at || 0) < 15 * 60000) return;
  }
  CLB.busy = true;
  try {
    const s = JSON.stringify(cbkData()),
      h = cbkHash(s);
    if (!manual && m && m.h === h) return;
    const d = await cbkPack(s);
    if (d.length > 900000) {
      if (manual) toast(tr('The copy is too large'));
      return;
    }
    const at = Date.now();
    await cbkCol()
      .doc(cbkDev + '_' + (Math.floor(at / 864e5) % 3))
      .set({ at, dev: cbkName(), n: tracks.length, p: pls.length, d });
    localStorage.setItem('voxelify-cbk', JSON.stringify({ u: myUid(), at, h }));
    CLB.list = null;
    if (manual) toast(tr('Saved to the cloud'));
    cbkUI();
  } catch (e) {
    if (manual)
      toast(
        tr(e && e.code === 'permission-denied' ? 'Not allowed.' : 'Couldn’t reach Google. Check the internet and try again.')
      );
  } finally {
    CLB.busy = false;
  }
}
/* новое устройство ничего не перезапишет само, пока человек один раз не посмотрит копии */
async function cbkFirst() {
  if (!cbkCan() || cfg.cbk === false) return;
  const m = cbkMeta();
  if (m && m.u === myUid()) return;
  try {
    const s = await cbkCol().limit(2).get();
    if (s.docs.some(d => !d.id.startsWith('libsyn')))
      toast(tr('There is a copy of your settings in the cloud: Profile → Account'));
    else {
      localStorage.setItem('voxelify-cbk', JSON.stringify({ u: myUid(), at: 0, h: '' }));
    }
  } catch (e) {}
}
/* узнать прежние треки в новой библиотеке */
function cbkMatch() {
  const k = new Map();
  for (const t of tracks) {
    if (t.auid) k.set('a' + t.auid, t.id);
    if (t.srcu) k.set('s' + t.srcu, t.id);
    k.set('n' + t.name + '|' + (t.artist || '') + '|' + (t.size || 0), t.id);
    const q = 'k' + onKey(t.name, t.artist);
    if (!k.has(q)) k.set(q, t.id);
  }
  return f =>
    (f[3] && k.get('a' + f[3])) ||
    (f[4] && k.get('s' + f[4])) ||
    k.get('n' + f[0] + '|' + f[1] + '|' + f[2]) ||
    k.get('k' + onKey(f[0], f[1])) ||
    null;
}
function cbkPls(D) {
  const id = cbkMatch(),
    ok = f => (Array.isArray(f) ? id(f) : null);
  (D.favs || []).forEach(f => {
    const i = ok(f);
    if (i != null) favs.add(i);
  });
  saveFav();
  for (const p of D.pls || []) {
    if (!p || !p.name) continue;
    const ids = (p.t || []).map(ok).filter(i => i != null);
    let q = pls.find(x => x.name === p.name);
    if (!q) {
      if (!ids.length) continue;
      q = plNew(p.name);
      if (q && p.artist) q.artist = p.artist;
    }
    if (q) ids.forEach(i => plAdd(q.id, i));
  }
  savePl();
  for (const r of D.lh || []) {
    const i = ok(r && r[0]);
    if (i != null && (!lh[i] || lh[i].n < r[1])) lh[i] = { n: +r[1] || 0, l: +r[2] || 0 };
  }
  saveHist();
}
/* вернуть настройки и плейлисты из облака */
async function cbkRestore(D) {
  if (!D || D.app !== 'voxelify') {
    toast(tr('Not a Voxelify backup'));
    return;
  }
  if (D.cfg && typeof D.cfg === 'object') {
    const keep = cfg.bgon;
    Object.assign(cfg, D.cfg, { bgon: keep });
    clampCfg();
    persist();
  }
  cbkPls(D);
  if (D.ls && +D.ls.sec > ls.sec) {
    ls.sec = +D.ls.sec;
    if (Array.isArray(D.ls.h) && D.ls.h.length === 24) ls.h = D.ls.h.map(Number);
    if (D.ls.since) ls.since = D.ls.since;
    try {
      localStorage.setItem('voxelify-stats', JSON.stringify(ls));
    } catch (e) {}
  }
  if (Array.isArray(D.fxp)) {
    for (const p of D.fxp) if (p && p.n && !FXP.some(x => x.n === p.n) && FXP.length < 20) FXP.push(p);
    fxpSave();
  }
  if (Array.isArray(D.radio)) {
    for (const r of D.radio) if (r && r.rbid && r.stream && !rFav.some(x => x.rbid === r.rbid)) rFav.push(r);
    rSave();
  }
  if (D.eggs) {
    Object.assign(eggDev, D.eggs);
    try {
      localStorage.setItem('voxelify-eggs', JSON.stringify(eggDev));
    } catch (e) {}
  }
  if (D.sx) {
    for (const k in D.sx) if (SXK[k]) sxDev[k] = sxDev[k] || D.sx[k];
    sxSave();
  }
  if (D.bdg && D.bdg.e) {
    bdg.e = { ...D.bdg.e, ...bdg.e };
    bdg.f = { ...D.bdg.f, ...bdg.f };
    bdgSave();
  }
  localStorage.setItem('voxelify-cbk', JSON.stringify({ u: myUid(), at: Date.now(), h: '' }));
  restyle();
  applyAudio();
  f2UI();
  toast(tr('Restored from the cloud'));
  const id = cbkMatch(),
    seen = new Set(),
    miss = [];
  for (const f of [...(D.favs || []), ...(D.pls || []).flatMap(p => p.t || [])])
    if (Array.isArray(f) && id(f) == null && (f[3] || /^https:/.test(f[4] || ''))) {
      const k = f[3] || f[4];
      if (!seen.has(k)) {
        seen.add(k);
        miss.push(f[3] ? ['a', f[3], f[0], f[1]] : ['u', f[4], f[0], f[1]]);
      }
    }
  if (miss.length)
    ask(
      trf('Download {n} online tracks from your playlists?', { n: Math.min(100, miss.length) }),
      async () => {
        await getShared({ n: tr('Restored tracks'), t: miss.slice(0, 100) });
        cbkPls(D);
        draw();
      },
      'Download'
    );
  cbkUI();
}
vxDlg('cbd', 'Cloud copy', '');
async function cbkOpen() {
  showAnim($('cbd'));
  const B = $('cbdb');
  if (!cbkCan()) {
    B.innerHTML = `<p class="hint">${esc(tr('Sign in with Google or e-mail first'))}</p>`;
    return;
  }
  B.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  try {
    const s = await cbkCol().limit(30).get();
    CLB.list = s.docs
      .filter(d => !d.id.startsWith('libsyn'))
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((x, y) => (y.at || 0) - (x.at || 0));
    B.innerHTML = CLB.list.length
      ? `<div class="adcg">${CLB.list.map(b => `<div class="adcr st"><span><b>${esc(new Date(b.at).toLocaleString(cfg.lang))}</b><small>${esc([b.dev, trf('tracks: {n}, albums: {p}', { n: +b.n || 0, p: +b.p || 0 })].filter(Boolean).join(' · '))}</small></span><button class="tg" data-cbr="${esc(b.id)}">${esc(tr('Restore'))}</button><button class="g" data-cbx="${esc(b.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button></div>`).join('')}</div><p class="hint">${esc(tr('Nothing on this device is deleted: settings are replaced, albums and favorites are added. Music files are not stored in the cloud.'))}</p>`
      : `<p class="hint">${esc(tr('No copies yet.'))}</p>`;
  } catch (e) {
    B.innerHTML = `<p class="hint">${esc(tr(e && e.code === 'permission-denied' ? 'Not allowed.' : 'Couldn’t reach Google. Check the internet and try again.'))}</p>`;
  }
}
$('cbdb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  const x = (CLB.list || []).find(q => q.id === (b.dataset.cbr || b.dataset.cbx));
  if (!x) return;
  if (b.dataset.cbr)
    ask(
      'Restore settings, albums and favorites from this copy?',
      async () => {
        try {
          await cbkRestore(await cbkUnpack(String(x.d || '')));
          vxHide('cbd');
        } catch (er) {
          toast(tr('Not a Voxelify backup'));
        }
      },
      'Restore'
    );
  else
    ask(
      'Delete this copy from the cloud?',
      async () => {
        try {
          await cbkCol().doc(x.id).delete();
          cbkOpen();
        } catch (er) {
          toast(tr('Not allowed.'));
        }
      },
      'Delete',
      true
    );
});
$('bexp')
  .closest('.fld')
  .insertAdjacentHTML(
    'afterend',
    `<div class="fld" id="cbkf"><span>${esc(tr('Cloud copy'))}</span><div class="rb wrap"><button class="tg" id="cbka"></button><button class="tg" id="cbks">${ico('cloudup')} ${esc(tr('Save now'))}</button><button class="tg" id="cbkr">${esc(tr('Copies in the cloud'))}</button></div><small class="hint" id="cbkh"></small></div>`
  );
function cbkUI() {
  const b = $('cbka');
  if (!b) return;
  const on = cfg.cbk !== false,
    m = cbkMeta();
  b.textContent = tr(on ? 'Automatic: on' : 'Automatic: off');
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on);
  $('cbkh').textContent = !myUid()
    ? tr(
        'Settings, albums, favorites and statistics are saved to your profile after you sign in with Google or e-mail. Only you can read them.'
      )
    : m && m.u === myUid() && m.at && m.h
      ? trf('Last copy: {d}', { d: new Date(m.at).toLocaleString(cfg.lang) })
      : tr('Settings, albums, favorites and statistics. Music files stay on your device.');
}
$('cbka').onclick = () => {
  cfg.cbk = cfg.cbk === false;
  persist();
  cbkUI();
};
$('cbks').onclick = () => cbkNow(true);
$('cbkr').onclick = cbkOpen;
const syncSet45 = syncSet;
syncSet = function () {
  syncSet45();
  cbkUI();
  f2UI();
};
cbkUI();
setInterval(() => {
  if (!document.hidden) cbkNow(false);
}, 60000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cbkNow(false);
});
const meLoad45 = meLoad;
meLoad = async function () {
  await meLoad45();
  cbkUI();
  setTimeout(cbkFirst, 1500);
};

/* #секретные достижения с редкими рамками: нигде не сказано, как их получить */
const SXK = {
  arc: 's_arc',
  moon: 's_moon',
  loop: 's_loop',
  titan: 's_titan',
  ny: 's_ny',
  warp: 's_warp',
  party: 's_party',
  prism: 's_prism',
  ghost: 's_ghost'
};
var sxDev = {};
try {
  sxDev = JSON.parse(localStorage.getItem('voxelify-sx') || '{}') || {};
} catch (e) {}
Object.assign(FRAMES, {
  s_arc: ['Retro arcade', 'x'],
  s_moon: ['Starlight', 'x'],
  s_loop: ['Rings', 'x'],
  s_titan: ['Volcano', 'x'],
  s_ny: ['New Year', 'x'],
  s_warp: ['Warp speed', 'x'],
  s_party: ['Rainbow party', 'x'],
  s_prism: ['Vivid', 'x'],
  s_ghost: ['Abyss', 'x']
});
const sxGot = () => ({ ...sxDev, ...((prof && prof.sx) || {}) }),
  sxSave = () => {
    try {
      localStorage.setItem('voxelify-sx', JSON.stringify(sxDev));
    } catch (e) {}
    if (loggedIn()) {
      const b = JSON.stringify(prof.sx || {});
      prof.sx = { ...(prof.sx || {}), ...sxDev };
      if (JSON.stringify(prof.sx) !== b) profSave();
    }
  };
function sxGet(k) {
  if (!SXK[k] || sxGot()[k]) return;
  sxDev[k] = Date.now();
  sxSave();
  eggGlow(tr('Secret achievement'), trf('A rare frame is yours: {name}', { name: tr(FRAMES[SXK[k]][0]) }));
  if (!$('prof').hidden) profDraw();
  uiPlay(true);
}
const SXF = Object.fromEntries(Object.entries(SXK).map(([k, f]) => [f, k])),
  unlocked45 = unlocked;
unlocked = function (kind, k) {
  return kind === 'frm' && SXF[k] ? isFounder() || !!sxGot()[SXF[k]] || giftHas(myGifts(), 'frm', k) : unlocked45(kind, k);
};
function sxParty() {
  if (T && T.role === 'host' && [...T.peers.values()].filter(p => p.ready).length >= 4) sxGet('party');
}
{
  const K0 = [
    'ArrowUp',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowLeft',
    'ArrowRight',
    'KeyB',
    'KeyA'
  ];
  let i = 0;
  addEventListener(
    'keydown',
    e => {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      i = e.code === K0[i] ? i + 1 : e.code === K0[0] ? 1 : 0;
      if (i === K0.length) {
        i = 0;
        sxGet('arc');
      }
    },
    true
  );
  let n = 0,
    t0 = 0;
  $('logo').addEventListener('click', () => {
    const t = Date.now();
    n = t - t0 < 700 ? n + 1 : 1;
    t0 = t;
    if (n >= 10) {
      n = 0;
      sxGet('arc');
    }
  });
}
{
  let last = null,
    lp = 0,
    reps = 0,
    run = 0,
    off = 0,
    quiet = 0;
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem('voxelify-bgs') || '[]') || [];
  } catch (e) {}
  setInterval(() => {
    const on = isPlaying(),
      d = new Date(),
      t = queue[idx];
    if (on) {
      run += 5;
      off = 0;
      if (d.getHours() === 0 && d.getMinutes() < 5) sxGet('moon');
      if (d.getMonth() === 0 && d.getDate() === 1) sxGet('ny');
      if (run >= 10800) sxGet('titan');
      if (!a.muted && a.volume > 0 && a.volume <= 0.011) {
        quiet += 5;
        if (quiet >= 300) sxGet('ghost');
      } else quiet = 0;
      const k = t && String(t.id),
        p = isFinite(a.duration) && a.duration > 20 ? a.currentTime / a.duration : 0;
      if (k && !t.radio) {
        if (k !== last) {
          last = k;
          reps = 0;
        } else if (lp > 0.6 && p < 0.4) reps++;
        lp = p;
        if (reps >= 10) sxGet('loop');
      }
    } else {
      off += 5;
      if (off > 600) run = 0;
    }
    if (speed >= SPMAX) sxGet('warp');
    if (T && T.role === 'guest' && (T.members || []).length >= 5) sxGet('party');
    if (BGT.includes(cfg.bgtpl) && cfg.bgtpl !== 'custom' && !(cfg.bgon && bgUrl)) {
      const q = cfg.bgtpl + cfg.bgvar;
      if (!seen.includes(q)) {
        seen.push(q);
        try {
          localStorage.setItem('voxelify-bgs', JSON.stringify(seen));
        } catch (e) {}
      }
      if (seen.length >= 33) sxGet('prism');
    }
  }, 5000);
}

/* #«Один из первых»: выдаёт основатель в консоли */
IC.firstb =
  '<defs><linearGradient id="vxfs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffb300"/><stop offset="1" stop-color="#ff5f3d"/></linearGradient></defs><path d="M12 1l3 2.200 3.700-.100 1.100 3.500 3 2.200-1.200 3.500 1.200 3.500-3 2.200-1.100 3.500-3.700-.100L12 23.600l-3-2.200-3.700.100-1.100-3.500-3-2.200 1.200-3.500-1.200-3.500 3-2.200 1.100-3.500 3.700.100z" fill="url(#vxfs)" stroke="none"/><path d="M12.900 6.500h-2l-3 1.900v2.200l2.400-1.300v8.200h2.600z" fill="#3a1500" stroke="none"/>'.replace(
    /(\.\d)00\b/g,
    '$1'
  );
SPB.first = ['firstb', 'One of the first'];
/* #«Помощник проекта»: лампочка с сердцем. Хранится среди подарков (gifts.help), их выдаёт только основатель */
IC.helpb =
  '<defs><linearGradient id="vxhp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ffb8"/><stop offset=".5" stop-color="#3dffb0"/><stop offset="1" stop-color="#12a8ff"/></linearGradient></defs><path d="M12 3.2a7.200 7.200 0 0 0-4.300 13c.7.6 1.100 1.300 1.200 2.100h6.200c.1-.8.5-1.500 1.200-2.100a7.200 7.200 0 0 0-4.300-13z" fill="url(#vxhp)" stroke="none"/><path d="M9.200 19.500h5.600v1.200a2.300 2.300 0 0 1-2.300 2.300h-1a2.300 2.300 0 0 1-2.300-2.300z" fill="#b9c6ff" stroke="none"/><path d="M12 14.600l-3.200-3.100a2 2 0 0 1 2.900-2.800l.3.300.3-.3a2 2 0 0 1 2.900 2.800z" fill="#0b2b3f" stroke="none"/><path d="M2.300 10.300h1.500M20.200 10.300h1.500M5 3.800l1 1M19 3.800l-1 1" stroke="#3dffb0" stroke-width="1.700" stroke-linecap="round" fill="none"/>'.replace(
    /(\.\d)00\b/g,
    '$1'
  );
SPB.helper = ['helpb', 'Project helper'];
/* выдать или забрать «Помощника»: остальные подарки остаются как были */
const helpSet = (m, on) => ({ gifts: { ...((m && m.gifts) || {}), help: on } });
const isHelper = m => !!(m && m.gifts && m.gifts.help === true);
const adcCard45 = adcCard;
adcCard = function () {
  adcCard45();
  const x = adcUser(),
    f = $('adcl').querySelector('[data-adc2=friend]');
  if (!x || !f) return;
  const m = ADC.mod[x.uid] || {};
  f.insertAdjacentHTML(
    'afterend',
    `<button class="adcr" data-adc3="first" role="switch" aria-checked="${!!m.first}"><span><b>${esc(tr('One of the first'))}</b><small>${esc(tr('A golden badge for those who came at the very beginning'))}</small></span><i class="adsw${m.first ? ' on' : ''}"></i></button><button class="adcr" data-adc3="helper" role="switch" aria-checked="${isHelper(m)}"><span><b>${esc(tr('Project helper'))}</b><small>${esc(tr('For those who helped the project with an idea or work'))}</small></span><i class="adsw${isHelper(m) ? ' on' : ''}"></i></button>`
  );
};
const adcDraw45 = adcDraw;
adcDraw = function () {
  adcDraw45();
  if (ADC.uid || !$('adcl').querySelector('.adcp')) return;
  const n = ADC.list.filter(x => !(ADC.mod[x.uid] || {}).first).length;
  if (n)
    $('adcl').insertAdjacentHTML(
      'beforeend',
      `<div class="adcga"><button data-adc3="all">${esc(trf('Give “One of the first” to everyone here ({n})', { n }))}</button></div>`
    );
};
$('adcl').addEventListener('click', e => {
  const b = e.target.closest('[data-adc3]');
  if (!b || !adcOwner()) return;
  if (b.dataset.adc3 === 'first') {
    const uid = ADC.uid,
      on = !(ADC.mod[uid] || {}).first;
    adcRun(() => adcMod(uid, { first: on }));
  } else if (b.dataset.adc3 === 'helper') {
    const m = ADC.mod[ADC.uid];
    adcRun(() => adcMod(ADC.uid, helpSet(m, !isHelper(m))));
  } else
    ask(
      trf('Give “One of the first” to everyone here ({n})', { n: ADC.list.filter(x => !(ADC.mod[x.uid] || {}).first).length }) +
        '?',
      () =>
        adcRun(async () => {
          for (const x of ADC.list)
            if (!(ADC.mod[x.uid] || {}).first && !(ADC.mod[x.uid] || {}).ban) await adcMod(x.uid, { first: true });
        }),
      'Yes'
    );
});

/* #у каждого аккаунта своя библиотека. Файлы лежат на устройстве и принадлежат аккаунту, список треков — в облаке */
{
  let k0 = null;
  try {
    k0 = JSON.parse(localStorage.getItem('voxelify-libk'));
  } catch (e) {}
  window.__lk = typeof k0 === 'string' ? k0 : libKey();
}
var LIB = { key: window.__lk, ghost: [], busy: false, h: '', tm: 0, u: '' };
try {
  localStorage.setItem('voxelify-libk', JSON.stringify(LIB.key));
} catch (e) {}
const libSlot = k => 'voxelify-lib:' + k,
  libR = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null') || d;
    } catch (e) {
      return d;
    }
  },
  libW = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
const libFk = f => (f[3] ? 'a' + f[3] : f[4] ? 's' + f[4] : 'n' + f[0] + '|' + f[1] + '|' + f[2]);
const libDel = () => libR('voxelify-libx:' + LIB.key, {}),
  libDelAdd = k => {
    const d = libDel();
    d[k] = Date.now();
    const e = Object.entries(d)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 800);
    libW('voxelify-libx:' + LIB.key, Object.fromEntries(e));
  };
function libSave(k) {
  libW(libSlot(k), { fav: [...favs], pl: pls, lh, ls, radio: rFav });
}
function libStop() {
  try {
    a.pause();
    raStop();
    a.removeAttribute('src');
    a.load();
  } catch (e) {}
  queue = [];
  idx = -1;
  uq = [];
  nextIdx = -1;
  tok++;
  if (pre) {
    URL.revokeObjectURL(pre.url);
    pre = null;
  }
  $('nt').textContent = 'Nothing playing';
  $('ns').textContent = 'Pick a track from the list';
  i18n();
  $('cov').innerHTML = cube('·', 48);
  document.title = appName();
  try {
    setPP(false);
  } catch (e) {}
  $('seek').value = 0;
  $('cur') && ($('cur').textContent = '0:00');
  $('dur').textContent = '0:00';
}
async function libOwn(from, to) {
  const raw = await listTracks00();
  for (const t of raw)
    if (libOwner(t) === from) {
      t.own = to;
      await saveMeta(t);
    }
}
/* библиотека того аккаунта, в который вошли */
function libLoad(k) {
  const s = libR(libSlot(k), {});
  favs = new Set(Array.isArray(s.fav) ? s.fav : []);
  pls = Array.isArray(s.pl) ? s.pl : [];
  lh = s.lh || {};
  ls = { sec: 0, h: Array(24).fill(0), t: {}, since: Date.now(), ...(s.ls || {}) };
  rFav = Array.isArray(s.radio) ? s.radio : [];
  saveFav();
  savePl();
  saveHist();
  saveStats();
  rSave();
  plOpen = null;
  onPlId = 0;
  lsLast = null;
}
async function libSync() {
  const k = libKey(),
    old = LIB.key;
  if (k === old || LIB.sw) return;
  LIB.sw = true;
  try {
    const acc = accCur();
    libStop();
    const same = old && acc && !ACC.list.some(x => libKeyOf(x) === old) && old === acc.id,
      gone = old && !ACC.list.some(x => libKeyOf(x) === old);
    if (same) {
      /* профиль на этом устройстве привязали к облаку: тот же человек, та же музыка */
      libSave(old);
      await libOwn(old, k);
      if (localStorage.getItem('voxelify-lib0') === old) localStorage.setItem('voxelify-lib0', k);
      localStorage.removeItem(libSlot(old));
    } else {
      libSave(old);
      if (gone && !k) {
        await libOwn(old, '');
      } else libLoad(k);
    }
    LIB.key = k;
    libW('voxelify-libk', k);
    LIB.ghost = [];
    LIB.h = '';
    await refresh();
    plSelFill();
    libGh();
    if (!old && k) {
      const n = (await listTracks00()).filter(t => libOwner(t) === '').length;
      if (n && libR('voxelify-libq:' + k, 0) !== n) {
        libW('voxelify-libq:' + k, n);
        ask(
          trf('There are {n} tracks on this device without an account. Move them into this account?', { n }),
          async () => {
            const g = libR(libSlot(''), {});
            await libOwn('', k);
            for (const i of g.fav || []) favs.add(i);
            for (const p of g.pl || []) if (!plById(p.id)) pls.push(p);
            for (const i in g.lh || {}) if (!lh[i]) lh[i] = g.lh[i];
            saveFav();
            savePl();
            saveHist();
            localStorage.removeItem(libSlot(''));
            await refresh();
            libPush(true);
          },
          'Move'
        );
      }
    }
  } finally {
    LIB.sw = false;
  }
  libPull();
}
const accUse46 = accUse;
accUse = function (id) {
  accUse46(id);
  libSync();
};
const accOut46 = accOut;
accOut = function () {
  libPush(true).catch(() => {});
  accOut46();
  libSync();
};
setInterval(() => {
  if (libKey() !== LIB.key) libSync();
}, 1200);
const delTrack46 = delTrack;
delTrack = async function (id) {
  const t = tracks.find(x => x.id === id);
  if (t && LIB.key) libDelAdd(libFk(fpOf(t)));
  return delTrack46(id);
};
/* список в облаке лежит рядом с копиями, читает его только владелец */
const libData = () => {
  const by = new Map(tracks.map(t => [t.id, t])),
    f = i => {
      const t = by.get(i);
      return t ? fpOf(t) : null;
    };
  return {
    v: 1,
    t: tracks.slice(0, 6000).map(t => [...fpOf(t), t.dur || 0, t.album || '', t.added || 0]),
    fav: [...favs].map(f).filter(Boolean),
    pls: pls.map(p => ({ name: p.name, artist: p.artist || '', t: p.ids.map(f).filter(Boolean) })),
    lh: Object.entries(lh)
      .map(([i, h]) => {
        const q = f(+i);
        return q ? [q, h.n, h.l] : null;
      })
      .filter(Boolean)
      .slice(0, 1500),
    sec: ls.sec,
    radio: rFav.slice(0, 200)
  };
};
const libDoc = () => cbkCol().doc('libsyn_0');
async function libGet() {
  const s = await libDoc().get();
  return s.exists ? await cbkUnpack(String(s.data().d || '')) : null;
}
const libCan = () => cbkCan() && LIB.key === myUid();
/* LB0 — что было на устройстве сразу после прошлой синхронизации: если запись пропала с одной стороны, значит, её там удалили */
const libBK = () => 'voxelify-libb:' + LIB.key;
function libMix(R) {
  const id = cbkMatch(),
    by = new Map(tracks.map(t => [t.id, t])),
    B = libR(libBK(), { f: [], p: {}, r: [] }),
    x = { ...((R && R.x) || {}), ...libDel() },
    key = f => {
      const i = id(f);
      return i != null ? libFk(fpOf(by.get(i))) : libFk(f);
    };
  for (const f of (R && R.t) || []) if (Array.isArray(f) && x[libFk(f)] && (+f[7] || 0) >= x[libFk(f)]) delete x[libFk(f)];
  for (const t of tracks) {
    const k = libFk(fpOf(t));
    if (x[k] && (+t.added || 0) >= x[k]) delete x[k];
  }
  const mix = (L, Q, base) => {
    const b = new Set(base),
      l = new Map(),
      q = new Map(),
      out = [];
    for (const f of L) l.set(key(f), f);
    for (const f of Q) if (Array.isArray(f)) q.set(key(f), f);
    for (const [k, f] of l) if (q.has(k) || !b.has(k) || !R) out.push([k, f]);
    for (const [k, f] of q)
      if (!l.has(k)) {
        const here = id(f) != null;
        if (b.has(k) && (here || x[k])) continue;
        if (!here && x[libFk(f)]) continue;
        out.push([k, f]);
      }
    return out;
  };
  const f0 = i => {
      const t = by.get(i);
      return t ? fpOf(t) : null;
    },
    rem = (R && R.pls) || [],
    base = { f: [], p: {}, r: [] },
    D = {};
  const loc = M => M.map(([, f]) => id(f)).filter(i => i != null),
    bk = M => M.filter(([, f]) => id(f) != null).map(m => m[0]);
  const fav = mix([...favs].map(f0).filter(Boolean), (R && R.fav) || [], B.f);
  D.fav = fav.map(m => m[1]);
  base.f = bk(fav);
  favs = new Set(loc(fav));
  D.pls = [];
  const seen = new Set();
  let keep = [];
  for (const p of pls) {
    const r = rem.find(q => q && q.name === p.name),
      L = p.ids.map(f0).filter(Boolean),
      b = B.p[p.name];
    if (seen.has(p.name)) {
      keep.push(p);
      continue;
    }
    seen.add(p.name);
    if (R && !r && b && L.length <= b.length && L.every(f => b.includes(key(f)))) continue;
    const M = mix(L, (r && r.t) || [], r ? b || [] : []);
    p.ids = [...new Set(loc(M))];
    if (r && r.artist && !p.artist) p.artist = r.artist;
    base.p[p.name] = bk(M);
    D.pls.push({ name: p.name, artist: p.artist || '', t: M.map(m => m[1]) });
    keep.push(p);
  }
  pls = keep;
  for (const r of rem)
    if (r && r.name && !seen.has(r.name) && !B.p[r.name]) {
      seen.add(r.name);
      const M = mix([], r.t || [], []),
        p = plNew(r.name);
      if (!p) continue;
      p.ids = [...new Set(loc(M))];
      if (r.artist) p.artist = r.artist;
      base.p[p.name] = bk(M);
      D.pls.push({ name: r.name, artist: r.artist || '', t: M.map(m => m[1]) });
    }
  const rb = new Set(B.r || []),
    rl = new Map(rFav.map(q => [q.rbid, q])),
    rr = new Map(((R && R.radio) || []).filter(q => q && q.rbid && q.stream).map(q => [q.rbid, q]));
  rFav = [...[...rl].filter(([k]) => !R || rr.has(k) || !rb.has(k)), ...[...rr].filter(([k]) => !rl.has(k) && !rb.has(k))]
    .map(e => e[1])
    .slice(0, 200);
  base.r = rFav.map(q => q.rbid);
  saveFav();
  savePl();
  rSave();
  if (R) {
    cbkPls({ lh: R.lh });
    if (+R.sec > ls.sec) {
      ls.sec = +R.sec;
      saveStats();
    }
  }
  if (plOpen && !plById(plOpen)) plOpen = null;
  draw();
  return { D, base, x };
}
async function libGhosts(R) {
  const id = cbkMatch(),
    x = { ...(R.x || {}), ...libDel() };
  LIB.R = R;
  LIB.ghost = (R.t || [])
    .filter(f => Array.isArray(f) && id(f) == null && !(x[libFk(f)] > (+f[7] || 0)))
    .map(f => ({ f, on: !!f[3] || /^https:/.test(f[4] || '') }));
  libGh();
}
/* переименованный файл — тот же трек: старое имя не должно вернуться как пропавшее */
const refresh47 = refresh;
refresh = async function () {
  const r = await refresh47();
  LIB.fk = new Map(tracks.map(t => [t.id, libFk(fpOf(t))]));
  return r;
};
const saveMeta47 = saveMeta;
saveMeta = async function (t) {
  const o = LIB.fk && LIB.fk.get(t.id);
  if (o && LIB.key) {
    const n = libFk(fpOf(t));
    if (n !== o) {
      libDelAdd(o);
      const d = libDel();
      delete d[n];
      libW('voxelify-libx:' + LIB.key, d);
      LIB.fk.set(t.id, n);
    }
  }
  return saveMeta47(t);
};
setInterval(() => {
  if (!document.hidden) libPush();
}, 45000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) libPush();
  else if (Date.now() - (LIB.pt || 0) > 120000) {
    LIB.pt = Date.now();
    libPull();
  }
});
let libN = 0;
const libBoot = setInterval(() => {
  if (++libN > 60 || !myUid()) {
    if (libN > 60) clearInterval(libBoot);
    return;
  }
  if (libCan() && LIB.ok !== LIB.key && !LIB.busy) {
    clearInterval(libBoot);
    LIB.pt = Date.now();
    libPull();
  }
}, 2000);
/* что есть в аккаунте, но нет на этом устройстве */
$('list').insertAdjacentHTML('afterend', '<section id="libgh" hidden></section>');
/* рисунок недостающего трека в списке */
function libGh() {
  const b = $('libgh'),
    G = LIB.ghost;
  if (!G.length || tab !== 'all' || pg || $('q').value.trim()) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  const n = G.filter(g => g.on).length;
  b.innerHTML =
    `<div class="lgh"><h3>${ico('cloudup')} ${esc(trf('On the account, not on this device: {n}', { n: G.length }))}</h3>${n ? `<button class="tg" data-lg="all">${esc(LIB.dl ? tr('Stop') : trf('Download online tracks ({n})', { n }))}</button>` : ''}</div>` +
    G.slice(0, LIB.more || 8)
      .map(
        (g, i) =>
          `<div class="lgr"><span><b>${esc(g.f[0])}</b><small>${esc([g.f[1], g.on ? '' : tr('The file is on another device')].filter(Boolean).join(' · '))}</small></span>${g.on ? `<button class="g" data-lg="${i}" aria-label="${esc(tr('Download'))}">${ico('dl')}</button>` : `<button class="g" data-lg="f${i}" aria-label="${esc(tr('Choose a file'))}">${ico('plus')}</button>`}<button class="g" data-lg="x${i}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button></div>`
      )
      .join('') +
    (G.length > (LIB.more || 8) ? `<button class="tg" data-lg="more">${esc(tr('Show all'))}</button>` : '');
}
async function libOne(g) {
  const f = g.f;
  if (f[3]) {
    let x = null;
    try {
      x = (await (await net(AU + '/tracks/' + encodeURIComponent(f[3]) + '?app_name=Voxelify')).json()).data;
    } catch (e) {}
    return saveRemote(
      x && x.id
        ? auTrack(x)
        : {
            auid: String(f[3]),
            name: f[0],
            artist: f[1],
            stream: AU + '/tracks/' + encodeURIComponent(f[3]) + '/stream?app_name=Voxelify'
          },
      false
    );
  }
  const blob = await (await net(f[4], 90000)).blob();
  if (!blob.size || blob.size > 120 * 1048576) throw new Error('size');
  const ti =
      String(f[0])
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .trim() || 'track',
    m = { name: f[0], fn: ti + '.mp3', size: blob.size, added: Date.now(), srcu: f[4] };
  if (f[1]) m.artist = f[1];
  if (f[6]) m.album = f[6];
  return putRaw(m, new File([blob], m.fn, { type: /^audio/.test(blob.type) ? blob.type : 'audio/mpeg' }));
}
async function libDl() {
  if (LIB.dl) {
    LIB.dl = false;
    libGh();
    return;
  }
  LIB.dl = true;
  const k = LIB.key;
  for (const g of LIB.ghost.filter(g => g.on)) {
    if (!LIB.dl || LIB.key !== k || offline()) break;
    try {
      await libOne(g);
    } catch (e) {
      g.on = false;
    }
    if (LIB.key !== k) break;
    LIB.ghost = LIB.ghost.filter(y => y !== g);
    libGh();
  }
  LIB.dl = false;
  if (LIB.key === k) {
    await refresh();
    libGh();
    libPush(true);
  }
}
$('libgh').addEventListener('click', async e => {
  const b = e.target.closest('[data-lg]');
  if (!b) return;
  const v = b.dataset.lg;
  if (v === 'all') libDl();
  else if (v === 'more') {
    LIB.more = 6000;
    libGh();
  } else if (v[0] === 'x') {
    const g = LIB.ghost[+v.slice(1)];
    ask(
      trf('Remove “{name}” from the account?', { name: g.f[0] }),
      () => {
        libDelAdd(libFk(g.f));
        LIB.ghost = LIB.ghost.filter(y => y !== g);
        LIB.h = '';
        libGh();
        libPush(true);
      },
      'Remove'
    );
  } else if (v[0] === 'f') $('file').click();
  else {
    const g = LIB.ghost[+v];
    b.disabled = true;
    try {
      await libOne(g);
      LIB.ghost = LIB.ghost.filter(y => y !== g);
      await refresh();
      libPush(true);
    } catch (x) {
      toast(tr('Download failed'));
    }
    libGh();
  }
});
const draw46 = draw;
draw = function () {
  draw46();
  libGh();
};
