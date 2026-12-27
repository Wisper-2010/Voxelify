/* ─── Баны, упоминания ролей, окно идей, карточки значков ─── */
/* ================= #Баны, которые действительно работают ================= */
function banGate() {
  const u = myUid(),
    m = u && MODT[u] && myMod();
  const on = !!(m && m.ban && !isFounder());
  document.documentElement.classList.toggle('banned', on);
  let b = $('banbar');
  if (!on) {
    if (b) b.remove();
    banWatch(false);
    return;
  }
  if (!b) {
    document.body.insertAdjacentHTML('beforeend', `<div id="banbar" role="alert">${ico('x')} <span></span></div>`);
    b = $('banbar');
  }
  b.querySelector('span').textContent =
    tr('Your account is banned') + (m.reason ? ': ' + m.reason : '') + '. ' + tr('You can still listen to music on this device.');
  banWatch(true);
  if (typeof SVV !== 'undefined' && SVV.ch) svvLeave();
  if (CALL.id) callEnd();
  if (T) togLeave();
}
setInterval(banGate, 3000);
/* ================= #Упоминания ролей, правила перед письмом, «Слушает…», приватность ================= */
/* #@роль: имя роли, вместо пробелов _ */
const svRoleTag = n =>
    String(n || '')
      .trim()
      .replace(/\s+/g, '_'),
  svRoleBy = (s, w) => svRoles(s).find(([, x]) => svRoleTag(x.n).toLowerCase() === String(w).toLowerCase());
const svCanRm = (rid, s) => {
  const x = ((svD(s) || {}).roles || {})[rid];
  return !!x && (x.mn || svCan('msg', s));
};
/* роли, упомянутые в тексте: только те, которые этому человеку можно звать */
function svRoleMen(txt) {
  const r = [...txt.matchAll(/(?:^|[\s(])@([^\s@]{2,30})/g)]
    .map(x => svRoleBy(SV.sid, x[1]))
    .filter(r => r && svCanRm(r[0]))
    .map(r => r[0]);
  return [...new Set(r)].slice(0, 10);
}
SV.rmHook = 1;
const svRoleMenu = q =>
  svRoles()
    .filter(([r, x]) => svCanRm(r) && svRoleTag(x.n).toLowerCase().startsWith(q.toLowerCase()))
    .slice(0, 4)
    .map(([, x]) => svRoleTag(x.n));
/* #правила перед первым сообщением */
const svNeedOk = s => {
  const d = svD(s),
    m = svMe(s);
  return !!(d && d.rq && m && !m.ok && d.own !== SV.uid && !svCan('adm', s) && !svGA(s, 'msg'));
};
function svRulesGate() {
  const g = $('svrg');
  if (!SV.sid || !svNeedOk(SV.sid)) {
    if (g) g.remove();
    return;
  }
  /* другой сервер или новый текст правил: рисуем заново */
  const key = SV.sid + '\n' + (svD().rules || '');
  if (g && g._k === key) return;
  if (g) g.remove();
  $('svl').insertAdjacentHTML(
    'beforebegin',
    `<div id="svrg"><h3>${ico('list')} ${esc(trf('Rules of “{name}”', { name: svD().n }))}</h3><div class="svrgt">${svLink(svD().rules || '')}</div><button class="tgbig" id="svrgok">${esc(tr('I accept'))}</button></div>`
  );
  $('svrg')._k = key;
  $('svrgok').onclick = async () => {
    try {
      await svRef(SV.sid).collection('mem').doc(SV.uid).update({ ok: true });
      svMe().ok = true;
      svRulesGate();
      svDraw();
    } catch (e) {
      svErr(e);
    }
  };
}
/* перечитать правила: пункт в меню сервера */
function svRulesShow() {
  vxq2Open('Server rules', `<div class="svrgt">${svLink(svD().rules || '')}</div>`, true);
}
/* правила и описание */
function svSetRules() {
  const B = $('svsb'),
    d = svD();
  if (!B || $('ssrl') || !d) return;
  B.querySelector('.svtop').insertAdjacentHTML(
    'afterend',
    `<h4>${esc(tr('Server rules'))}</h4><textarea id="ssrl" class="num txt" rows="4" maxlength="2000" data-sug placeholder="${esc(tr('Be kind. No spam. No ads without asking.'))}">${esc(d.rules || '')}</textarea>${vxSw('ssrq', !!d.rq, 'New members must agree to the rules', 'They can read, but write only after “I agree”')}<h4>${esc(tr('About the server'))}</h4><textarea id="ssds" class="num txt" rows="2" maxlength="300" placeholder="${esc(tr('What is this server about?'))}">${esc(d.ds || '')}</textarea>`
  );
  svRoles().forEach(([r, x]) => {
    const det = B.querySelector(`.ssr[data-r="${r}"] .rb`);
    if (det && !det.parentNode.querySelector('[data-ss="mn"]'))
      det.insertAdjacentHTML(
        'afterend',
        vxSw('ssmn_' + r, !!x.mn, 'Anyone can @mention this role').replace(
          '<button class="adcr"',
          '<button class="adcr" data-ss="mn"'
        )
      );
  });
}
$('svsb').addEventListener(
  'change',
  e => {
    const t = e.target;
    if (t.id === 'ssrl') {
      const rules = t.value.slice(0, 2000).trim();
      /* без текста соглашаться не с чем: согласие выключается само */
      svUpd({ rules, ...(rules || !svD().rq ? {} : { rq: false }) });
    } else if (t.id === 'ssds') svUpd({ ds: t.value.slice(0, 300) });
  },
  true
);
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#ssrq,[data-ss="mn"]');
    if (!b) return;
    e.stopPropagation();
    if (b.id === 'ssrq') {
      const rules = $('ssrl').value.slice(0, 2000).trim();
      if (!svD().rq && !rules) {
        toast(tr('Write the rules first'));
        $('ssrl').focus();
        return;
      }
      svUpd({ rules, rq: !svD().rq });
    } else {
      const r = b.id.slice(5),
        roles = JSON.parse(JSON.stringify(svD().roles));
      roles[r].mn = !roles[r].mn;
      SV.ro = r;
      svUpd({ roles });
    }
  },
  true
);

/* #«Слушает…» рядом с именем: пишется в профиль не чаще раза в 30 секунд */
var LN = { k: '', at: 0, tm: 0 };
async function lnPush(t) {
  const a = accCur();
  if (!a || !a.google || !FB || !cbkCan() || prof.sl === false || myMod().ban) return;
  /* невидимка не показывает, что слушает */
  if (t && SV.st0 === 'off') return;
  const k = t ? t.name + '|' + (t.artist || '') : '';
  if (k === LN.k) return;
  clearTimeout(LN.tm);
  const go = async () => {
    LN.k = k;
    LN.at = Date.now();
    try {
      await FB.db
        .collection('users')
        .doc(a.google.uid)
        .update({
          ln: t
            ? {
                t: String(t.name || '').slice(0, 100),
                a: String(t.artist || '').slice(0, 80),
                at: Date.now(),
                ...lnSrc(t),
                ...(LN.r ? { r: LN.r } : {})
              }
            : {}
        });
    } catch (e) {}
  };
  const wait = Math.max(0, 30000 - (Date.now() - LN.at));
  if (wait) LN.tm = setTimeout(go, wait);
  else go();
}
setInterval(() => {
  const t = queue[idx];
  if (t && isPlaying() && !t.radio) lnPush(t);
  else if (LN.k && !isPlaying()) lnPush(null);
}, 5000);
const lnOf = d => (d && d.ln && d.ln.t && Date.now() - (+d.ln.at || 0) < 15 * 60000 ? d.ln : null),
  lnTxt = l => '♫ ' + l.t + (l.a ? ' — ' + l.a : '');
/* в списке участников вместо статуса — чем человек занят: экран, голосовой канал, песня */
function svPaneListening() {
  $('svp')
    .querySelectorAll('.svu[data-svu]')
    .forEach(b => {
      const u = b.dataset.svu,
        L = svSt(u) === 'off' ? [] : actOf(u),
        sm = b.querySelector('small');
      b.classList.toggle('off', svSt(u) === 'off');
      if (L.length && sm) {
        sm.innerHTML = actHtml(L);
        sm.classList.toggle('ln', !!lnOf(svU(u)));
      }
    });
}
/* песня из интернета: вместе с названием уходит ссылка, чтобы её могли включить другие. Свои файлы никуда не отправляются */
function lnSrc(t) {
  const x = fplItem(t);
  return x ? { u: x.u, ...(x.c ? { c: x.c } : {}) } : {};
}
/* «Слушает…» в чужом профиле: нажатие включает ту же песню */
function pubListening() {
  const l = lnOf(pubD);
  if (!l) return;
  const im = fplU(l.c) ? `<img src="${esc(l.c)}" alt="" referrerpolicy="no-referrer">` : `<i>${ico('note')}</i>`;
  $('pubb')
    .querySelector('.pch')
    .insertAdjacentHTML(
      'afterend',
      `<div class="publn"><button class="lnplay" title="${esc(tr('Listen'))}">${im}<span><small>${esc(tr('Listening to'))}</small><b>${esc(l.t)}</b>${l.a ? `<em>${esc(l.a)}</em>` : ''}</span>${ico('play')}</button>${lnRoom(l) ? `<button class="tg" data-lnr>${ico('users')} ${esc(tr('Listen together'))}</button>` : ''}</div>`
    );
}
const lnRoom = l => (l && /^[A-Z0-9]{4,10}$/.test(l.r || '') ? l.r : '');
/* включить песню, которую слушает другой человек: по ссылке, из своей медиатеки или найти такую же в интернете */
async function lnPlay(l) {
  const own = tracks.find(t => onKey(t.name, t.artist) === onKey(l.t, l.a));
  if (own) {
    playNow(own);
    return;
  }
  if (fplU(l.u)) {
    fplPlay([{ t: l.t, a: l.a, u: l.u, c: fplU(l.c) ? l.c : '', at: l.at }], 0);
    return;
  }
  toast(tr('Searching…'));
  try {
    const L = await auFetch(l.t + (l.a ? ' ' + l.a : '')),
      k = onKey(l.t, l.a),
      x = L.find(y => y && y.is_streamable !== false && onKey(y.title, gsWho(y)) === k);
    if (!x) {
      toast(tr('Nothing found'));
      return;
    }
    queue = [auTrack(x)];
    uq = [];
    play(0);
  } catch (e) {
    toast(onErr(e));
  }
}
/* войти в комнату, где человек слушает музыку вместе с друзьями */
function lnJoin(r) {
  if (!T || T.code !== r) {
    if (T) togLeave(true);
    togJoin(r);
  }
  showAnim($('tog'));
  togDraw();
}

/* #приватность и правила сообщества */
$('delall')
  .closest('.fld')
  .insertAdjacentHTML(
    'afterend',
    `<div class="fld"><span>${esc(tr('Rules and privacy'))}</span><div class="rb wrap"><a class="tg" href="privacy.html" target="_blank" rel="noopener">${esc(tr('Privacy policy'))}</a><a class="tg" href="rules.html" target="_blank" rel="noopener">${esc(tr('Community rules'))}</a></div></div>`
  );
/* ================= #Окно идей ================= */
async function idOpen() {
  showAnim($('idd'));
  const B = $('iddb'),
    all = ADM === 'owner' || myStaff() === 'dev';
  B.innerHTML = `<p class="hint idh">${esc(tr(all ? 'Ideas from the team. Everyone with the role of a developer can send them.' : 'Your ideas go to the lead developer.'))}</p><div class="idf"><textarea id="idt" class="num txt" rows="4" maxlength="1000" placeholder="${esc(tr('What should we make or change?'))}"></textarea><div class="idfb"><small id="idn">0 / 1000</small><button id="ids" class="tgbig">${ico('send')} ${esc(tr('Send'))}</button></div></div><h4 class="idlh">${esc(tr(all ? 'All ideas' : 'Your ideas'))}</h4><div id="idl"><div class="tgwait"><span class="spin"></span></div></div>`;
  $('idt').oninput = () => {
    $('idn').textContent = $('idt').value.length + ' / 1000';
  };
  setTimeout(() => $('idt').focus(), 60);
  try {
    let q = FB.db.collection('ideas');
    q = all ? q.orderBy('at', 'desc').limit(100) : q.where('uid', '==', myUid()).limit(60);
    const S = await q.get(),
      L = S.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => y.at - x.at),
      U = {};
    await Promise.all([...new Set(L.map(x => x.uid))].map(async u => (U[u] = (await userGet(u)) || {})));
    if ($('idl'))
      $('idl').innerHTML =
        L.map(x => {
          const u = U[x.uid];
          return `<div class="idc">${avHtml({ name: u.name || u.handle, col: u.col, av: u.av }, 36)}<div><div class="idch"><b>${esc(u.name || '?')}</b><small>@${esc(u.handle || '')} · ${hhmm(x.at)}</small></div><p>${esc(x.text || '')}</p></div>${ADM === 'owner' || x.uid === myUid() ? `<button class="g" data-idx="${esc(x.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button>` : ''}</div>`;
        }).join('') || `<p class="hint idemp">${ico('spark')}<br>${esc(tr('No ideas yet.'))}</p>`;
  } catch (e) {
    if ($('idl')) $('idl').innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}
/* ================= #Карточки значков, мои фоны, дневной и ночной стиль ================= */

/* #нажатие на значок: что это и как получить */
const BHOW = {
  owner: ['The creator of Voxelify', 'Only the lead developer has it.'],
  admin: ['Keeps order on Voxelify', 'The lead developer gives it to people who help to keep order.'],
  friend: [
    'Someone the creator knows',
    'The lead developer gives it personally to people they know. It can’t be bought or earned.'
  ],
  verified: ['A real, checked profile', 'Given to artists, creators and well-known people after a check by the administration.'],
  first: ['Here since the very beginning', 'Given to those who came to Voxelify at the very start.'],
  helper: [
    'Helped the project with an idea or work',
    'The lead developer gives it to people whose ideas or help made Voxelify better.'
  ]
};
const BTEAM = 'A role in the Voxelify team. Only the lead developer gives it.',
  BSHOP = 'Buy it in the shop: Profile → Shop.';
vxDlg('bdd', 'Badge', '');
function bdgCard(el) {
  const tip = el.dataset.tip || el.title || '',
    k =
      el.dataset.bk ||
      (el.classList.contains('vbadge')
        ? 's:verified'
        : el.classList.contains('rbadge')
          ? 's:' + ([...el.classList].find(c => c !== 'rbadge' && SPB[c]) || '')
          : 'b:' + (BADGES.find(y => tr(y[2]) === tip) || [''])[0]);
  let ic = '',
    name = '',
    what = '',
    how = '',
    shop = false,
    have = false;
  if (k.startsWith('s:')) {
    const s = k.slice(2),
      sp = SPB[s];
    if (!sp) return;
    ic = sp[0];
    name = tr(sp[1]);
    if (BHOW[s]) {
      what = tr(BHOW[s][0]);
      how = tr(BHOW[s][1]);
    } else if (/^r_(vip|prem|leg)$/.test(s)) {
      what = tr(PERKS[s.slice(2)][0]);
      how = tr(BSHOP);
      shop = true;
    } else {
      what = tr(sp[1]);
      how = tr(BTEAM);
    }
    have = spHas(myMod(), s) || (s === 'owner' && isFounder());
  } else {
    const b = BADGES.find(y => y[0] === k.replace(/^b:/, ''));
    if (!b) return;
    ic = b[1];
    name = tr(b[2]);
    what = tr('An achievement');
    how = tr(b[3]);
    have = typeof badgeOn === 'function' && badgeOn(b[0]);
  }
  $('bdd').querySelector('h2').textContent = name;
  $('bddb').innerHTML =
    `<div class="bdcard"><span class="bdbig ${esc(k.replace(/^s:/, ''))}">${ico(ic)}</span><p class="bdwhat">${esc(what)}</p><div class="bdhow"><b>${esc(tr('How to get it'))}</b><p>${esc(how)}</p></div>${have ? `<p class="bdhave">${ico('check')} ${esc(tr('You have it'))}</p>` : ''}${shop && !have ? `<button class="tgbig" id="bdshop">${esc(tr('Open the shop'))}</button>` : ''}</div>`;
  const sb = $('bdshop');
  if (sb)
    sb.onclick = () => {
      vxHide('bdd');
      shopOpen();
    };
  showAnim($('bdd'));
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('.rbadge,.vbadge,.ebdg');
    if (!b || b.closest('#pbdg,.bdg,#cm')) return;
    e.preventDefault();
    e.stopPropagation();
    $('btip') && $('btip').classList.remove('on');
    bdgCard(b);
  },
  true
);

/* #мои фоны: сохраняются списком и файлом */
const MYBG = () => libR('voxelify-mybg', []);
function mybgSave(o) {
  const L = MYBG(),
    c = cbClean(o);
  c.name = (c.name || '').trim() || tr('My background') + ' ' + (L.length + 1);
  const i = L.findIndex(x => x.name === c.name);
  if (i >= 0) L[i] = c;
  else L.unshift(c);
  if (L.length > 30) L.length = 30;
  try {
    localStorage.setItem('voxelify-mybg', JSON.stringify(L));
    toast(trf('Saved: {name}', { name: c.name }));
  } catch (e) {
    toast(tr('Not enough space on the device'));
  }
}
function mybgFile(o) {
  const c = cbClean(o),
    b = new Blob([JSON.stringify({ app: 'voxelify-bg', v: 1, bg: c })], { type: 'application/json' }),
    u = URL.createObjectURL(b),
    a = document.createElement('a');
  a.href = u;
  a.download =
    (String(c.name || 'background')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .trim() || 'background') + '.voxbg';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
document.body.insertAdjacentHTML('beforeend', '<input type="file" id="mybgf" accept=".voxbg,application/json" hidden>');
$('mybgf').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f || f.size > 3e6) {
    toast(tr('Not a Voxelify background'));
    return;
  }
  try {
    const j = JSON.parse(await f.text());
    if (j.app !== 'voxelify-bg' || !j.bg) throw 0;
    const c = cbClean(j.bg);
    if (c.k === 'image' && !canPic()) {
      picNo();
      return;
    }
    mybgSave(c);
    cbApplyBg(c, c.name);
    mybgDraw();
  } catch (x) {
    toast(tr('Not a Voxelify background'));
  }
};
function mybgDraw() {
  const box = $('mybgl');
  if (!box) return;
  const L = MYBG();
  box.innerHTML = L.length
    ? L.map(
        (b, i) =>
          `<div class="mybg"><button class="mybgp" data-mbu="${i}" style="--a:${esc(b.c[0])};--b:${esc(b.c[1])};--c:${esc(b.c[2])}" aria-label="${esc(tr('Set'))}"><i></i><span>${esc(b.name)}</span></button><button class="g" data-mbf="${i}" aria-label="${esc(tr('Download as a file'))}">${ico('dl')}</button><button class="g" data-mbx="${i}" aria-label="${esc(tr('Delete'))}">${ico('x')}</button></div>`
      ).join('')
    : `<p class="hint">${esc(tr('Nothing saved yet. Make a background and press “Save to my backgrounds”.'))}</p>`;
}
const cbEdDraw54 = cbEdDraw;
cbEdDraw = function () {
  cbEdDraw54();
  const B = $('cbb');
  if (!B || $('mybgs')) return;
  B.insertAdjacentHTML(
    'beforeend',
    `<div class="fld" id="mybgs"><span>${esc(tr('My backgrounds'))}</span><div class="rb wrap"><button class="tg on" id="mybgsave">${ico('plus')} ${esc(tr('Save to my backgrounds'))}</button><button class="tg" id="mybgdl">${ico('dl')} ${esc(tr('Download as a file'))}</button><button class="tg" id="mybgup">${ico('cloudup')} ${esc(tr('Load from a file'))}</button></div><div id="mybgl"></div></div>`
  );
  mybgDraw();
};
$('cbb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#mybgsave,#mybgdl,#mybgup,[data-mbu],[data-mbf],[data-mbx]');
    if (!b) return;
    e.stopPropagation();
    const L = MYBG();
    if (b.id === 'mybgsave') {
      mybgSave(cbEd);
      mybgDraw();
    } else if (b.id === 'mybgdl') mybgFile(cbEd);
    else if (b.id === 'mybgup') $('mybgf').click();
    else if (b.dataset.mbu) {
      const o = L[+b.dataset.mbu];
      if (o) {
        cbEd = cbClean(o);
        cbApplyBg(o, o.name);
        cbEdDraw();
      }
    } else if (b.dataset.mbf) {
      const o = L[+b.dataset.mbf];
      if (o) mybgFile(o);
    } else if (b.dataset.mbx) {
      L.splice(+b.dataset.mbx, 1);
      localStorage.setItem('voxelify-mybg', JSON.stringify(L));
      mybgDraw();
    }
  },
  true
);
/* в галерее: скачать чужой фон файлом */
const cbGalDraw54 = cbGalDraw;
cbGalDraw = async function () {
  await cbGalDraw54();
  $('cbb')
    .querySelectorAll('[data-cbuse]')
    .forEach(b => {
      if (b.parentNode.querySelector('[data-cbfile]')) return;
      b.insertAdjacentHTML(
        'afterend',
        `<button class="g" data-cbfile="${esc(b.dataset.cbuse)}" aria-label="${esc(tr('Download as a file'))}">${ico('dl')}</button>`
      );
    });
};
$('cbb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-cbfile]');
    if (!b) return;
    e.stopPropagation();
    const g = (cbGal || []).find(x => x.id === b.dataset.cbfile);
    if (g) {
      mybgFile(g);
      mybgSave(g);
    }
  },
  true
);

/* #стиль по времени суток */
var DN = { ...{ on: false, day: 'sakura', night: 'synth', dh: 7, nh: 20 }, ...libR('voxelify-daynight', {}) };
const dnSave = () => libW('voxelify-daynight', DN),
  dnNow = () => {
    const h = new Date().getHours();
    return (DN.dh <= DN.nh ? h >= DN.dh && h < DN.nh : h >= DN.dh || h < DN.nh) ? 'day' : 'night';
  };
function dnTick(force) {
  if (!DN.on) return;
  const p = dnNow(),
    k = DN[p],
    last = libR('voxelify-dnlast', '');
  if (!STYLES[k] || (!force && last === p)) return;
  libW('voxelify-dnlast', p);
  Object.assign(cfg, { nfx: '' }, STYLES[k][1]);
  clampCfg();
  restyle();
}
setInterval(dnTick, 60000);
setTimeout(() => dnTick(false), 800);
{
  const at = $('bgsfld') || document.querySelector('.seg[data-k="bgtpl"]').closest('.fld'),
    opts = v =>
      Object.entries(STYLES)
        .map(([k, [n]]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(tr(n))}</option>`)
        .join(''),
    hrs = v =>
      Array.from(
        { length: 24 },
        (_, h) => `<option value="${h}"${h === +v ? ' selected' : ''}>${String(h).padStart(2, '0')}:00</option>`
      ).join('');
  at.insertAdjacentHTML(
    'afterend',
    `<div class="fld" id="dnfld"><span>${esc(tr('Style by the time of day'))}</span><div class="rb"><button class="tg${DN.on ? ' on' : ''}" id="dnon" aria-pressed="${DN.on}">${esc(tr(DN.on ? 'On' : 'Off'))}</button></div><div class="dng"><label>${ico('sun')} ${esc(tr('Day'))}<select id="dnday" class="num txt">${opts(DN.day)}</select></label><label>${esc(tr('from'))}<select id="dndh" class="num txt">${hrs(DN.dh)}</select></label><label>${ico('moon')} ${esc(tr('Night'))}<select id="dnnight" class="num txt">${opts(DN.night)}</select></label><label>${esc(tr('from'))}<select id="dnnh" class="num txt">${hrs(DN.nh)}</select></label></div><small class="hint">${esc(tr('For example Sakura in the day and Synthwave at night. Your own changes stay until the next switch.'))}</small></div>`
  );
}
$('dnfld').addEventListener('click', e => {
  if (e.target.closest('#dnon')) {
    DN.on = !DN.on;
    dnSave();
    const b = $('dnon');
    b.classList.toggle('on', DN.on);
    b.setAttribute('aria-pressed', DN.on);
    b.textContent = tr(DN.on ? 'On' : 'Off');
    if (DN.on) dnTick(true);
  }
});
$('dnfld').addEventListener('change', e => {
  const t = e.target,
    K = { dnday: 'day', dnnight: 'night', dndh: 'dh', dnnh: 'nh' }[t.id];
  if (!K) return;
  DN[K] = /h$/.test(K) ? +t.value : t.value;
  dnSave();
  dnTick(true);
});
