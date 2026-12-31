/* ─── Упоминания @ник ─── */
/* ================= #упоминания: @ник в личных чатах, на серверах и в комнатах, @time и @track ================= */
/* время для всех: в сообщении лежит <t:секунды>, и каждый видит его в своём часовом поясе. В поле ввода оно выглядит как @27.12.2026_18:00 */
const TMF = /@(\d\d)\.(\d\d)\.(\d{4})_(\d\d):(\d\d)/g,
  tmField = d => {
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}_${p(d.getHours())}:${p(d.getMinutes())}`;
  },
  tmOut = t =>
    t.replace(TMF, (m, d, mo, y, h, mi) => {
      const x = new Date(+y, mo - 1, +d, +h, +mi).getTime();
      return x > 0 ? `<t:${Math.round(x / 1000)}>` : m;
    }),
  tmIn = t => String(t).replace(/<t:(\d{9,11})>/g, (m, n) => '@' + tmField(new Date(n * 1000))),
  tmSay = (n, o) => new Date(n * 1000).toLocaleString(cfg.lang, o || { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
  /* словами: для списка чатов и уведомлений */
  tmText = t => t.replace(/<t:(\d{9,11})>/g, (m, n) => tmSay(n)),
  /* плашкой: в самом сообщении */
  tmHtml = h =>
    h.replace(
      /&lt;t:(\d{9,11})&gt;/g,
      (m, n) => `<span class="mnt tm" title="${esc(tmSay(n, { dateStyle: 'full', timeStyle: 'short' }))}">${ico('timer')}${esc(tmSay(n))}</span>`
    );

/* подсказка под полем: стрелки выбирают, Tab и Enter вставляют, Esc закрывает.
   list(начало слова) отдаёт строки: { n: имя, h: что вставить, p: портрет } — человек, { h, s: пояснение, x: 1 } — особое; go(вставить) — своё действие.
   o.head — заголовок списка, o.known(слово) — подсвечивать ли @слово прямо в поле */
function mnBind(inp, box, list, o) {
  let L = [],
    k = 0,
    n = 0;
  mnHl(inp, o.known);
  const q = () => {
    const m = inp.value.slice(0, inp.selectionStart).match(/(?:^|[\s(])@([^\s@]{0,30})$/);
    return m ? m[1].toLowerCase() : null;
  };
  const row = (x, i) =>
    `<button type="button" data-mi="${i}" class="${x.x ? 'mnsp' : ''}${i === k ? ' on' : ''}">${x.p || ''}<b>${esc(x.x ? '@' + x.h : x.n)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</button>`;
  const draw = () => {
    const ppl = L.filter(x => !x.x).length;
    box.innerHTML =
      (ppl ? `<h5>${esc(tr(o.head || 'Members'))}</h5>` : '') +
      L.map((x, i) => (i && i === ppl ? '<hr>' : '') + row(x, i)).join('');
    box.hidden = !L.length;
  };
  const upd = async () => {
    const s = q(),
      me = ++n;
    if (s === null) {
      box.hidden = true;
      L = [];
      return;
    }
    const r = await list(s);
    if (me !== n) return;
    L = [...r.filter(x => !x.x).slice(0, 8), ...r.filter(x => x.x)];
    k = 0;
    draw();
  };
  const put = i => {
    const x = L[i];
    if (!x) return;
    const p = inp.selectionStart,
      v = inp.value,
      a = v.slice(0, p).replace(/@[^\s@]*$/, ''),
      ins = w => {
        inp.focus();
        inp.value = a + w + ' ' + v.slice(p);
        inp.setSelectionRange(a.length + w.length + 1, a.length + w.length + 1);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      };
    box.hidden = true;
    L = [];
    if (x.go) x.go(ins);
    else ins('@' + x.h);
  };
  inp.addEventListener('input', upd);
  inp.addEventListener('blur', () =>
    setTimeout(() => {
      if (document.activeElement !== inp) box.hidden = true;
    }, 150)
  );
  inp.addEventListener(
    'keydown',
    e => {
      if (box.hidden || !L.length || e.isComposing) return;
      const st = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        st();
        k = (k + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length;
        draw();
        box.querySelector('.on').scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
        st();
        put(k);
      } else if (e.key === 'Escape') {
        st();
        box.hidden = true;
      }
    },
    true
  );
  box.addEventListener('mousedown', e => e.preventDefault());
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-mi]');
    if (b) put(+b.dataset.mi);
  });
}

/* #плашка в поле: textarea не умеет красить слова, поэтому поверх лежит прозрачная копия текста, где @слова светятся */
function mnHl(inp, known) {
  const o = document.createElement('div'),
    V = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(inp), 'value');
  o.className = 'mnhl';
  o.hidden = true;
  o.setAttribute('aria-hidden', 'true');
  inp.after(o);
  const move = () => {
    if (o.firstChild) o.firstChild.style.transform = `translate(${-inp.scrollLeft}px,${-inp.scrollTop}px)`;
  };
  const draw = () => {
    const v = V.get.call(inp);
    let h = '',
      at = 0;
    if (v.includes('@'))
      for (const m of v.matchAll(/(^|[\s(])@([^\s@,!?;)]{1,30})/g)) {
        const w = m[2].replace(/[.:]+$/, ''),
          st = m.index + m[1].length;
        if (!w || (!known(w.toLowerCase()) && !/^\d\d\.\d\d\.\d{4}_\d\d:\d\d$/.test(w))) continue;
        h += esc(v.slice(at, st)) + `<mark>@${esc(w)}</mark>`;
        at = st + 1 + w.length;
      }
    o.hidden = !at;
    if (!at) {
      o.textContent = '';
      return;
    }
    const c = getComputedStyle(inp),
      T = inp.tagName === 'TEXTAREA',
      S = o.style;
    for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'fontVariantNumeric', 'fontFeatureSettings', 'letterSpacing', 'wordSpacing', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'textAlign', 'direction'])
      S[p] = c[p];
    S.lineHeight = T ? c.lineHeight : inp.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) + 'px';
    S.whiteSpace = T ? 'pre-wrap' : 'pre';
    S.left = inp.offsetLeft + inp.clientLeft + 'px';
    S.top = inp.offsetTop + inp.clientTop + 'px';
    S.width = inp.clientWidth + 'px';
    S.height = inp.clientHeight + 'px';
    o.innerHTML = `<span>${h + esc(v.slice(at))}\u200b</span>`;
    move();
  };
  /* приложение само меняет текст (отправка, правка): копия должна это заметить */
  Object.defineProperty(inp, 'value', {
    configurable: true,
    get: () => V.get.call(inp),
    set: x => {
      V.set.call(inp, x);
      draw();
    }
  });
  inp.addEventListener('input', draw);
  inp.addEventListener('scroll', move);
  new ResizeObserver(draw).observe(inp);
}

/* портрет с точкой «в сети» для списка */
const mnAv = (d, st) =>
  `<span class="svdot ${st || 'off'}">${avHtml({ name: d.name || d.handle, col: d.col, av: d.av }, 28)}<i></i></span>`;
/* особые слова: @time — время, которое каждый увидит в своём часовом поясе, @track — песня, которая играет сейчас */
function mnMore(s) {
  const t = queue[idx],
    fit = (...w) => w.some(x => x.toLowerCase().startsWith(s));
  return [
    ...(fit('time', tr('Time')) ? [{ h: 'time', s: tr('A time in the time zone of each reader'), x: 1, go: mnTime }] : []),
    ...(t && fit('track', tr('Track'))
      ? [{ h: 'track', s: tr('The song you are playing'), x: 1, go: ins => ins('🎧 ' + [t.artist, t.name].filter(Boolean).join(' — ').slice(0, 120)) }]
      : [])
  ];
}
/* окно выбора времени */
function mnTime(ins) {
  const d = new Date(Math.ceil((Date.now() + 6e5) / 3e5) * 3e5);
  vxq2Open(
    'Time',
    `<label class="fld"><span>${esc(tr('When'))}</span><input id="mntw" type="datetime-local" class="num txt" value="${svLatDl(+d)}"></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="mntok">${esc(tr('Add'))}</button></div>`
  );
  $('mntok').onclick = () => {
    const x = new Date($('mntw').value);
    if (!(+x > 0)) return;
    vxHide('vxq2');
    ins('@' + tmField(x));
  };
}
/* @слова в тексте сообщения становятся кнопками; true, если упомянули вас */
function mnDeco(el, known, mine) {
  let hit = false;
  const W = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: t => (t.parentElement.closest('a,button,.mnt') ? 2 : 1)
    }),
    T = [];
  while (W.nextNode()) T.push(W.currentNode);
  for (const t of T) {
    const s = t.nodeValue,
      re = /(^|[\s(])@([^\s@,!?;:)]{1,30})/g;
    let m,
      at = 0,
      f = null;
    while ((m = re.exec(s))) {
      const w = m[2].replace(/[.]+$/, ''),
        lw = w.toLowerCase(),
        me = !!mine && lw === mine;
      if (!me && !known(lw)) continue;
      f = f || document.createDocumentFragment();
      const st = m.index + m[1].length;
      f.append(s.slice(at, st));
      const b = document.createElement(known(lw) === 'p' ? 'button' : 'span');
      b.className = 'mnt' + (me ? ' me' : '');
      if (b.tagName === 'BUTTON') {
        b.type = 'button';
        b.dataset.mnh = w;
      }
      b.textContent = '@' + w;
      f.append(b);
      at = st + 1 + w.length;
      if (me) hit = true;
    }
    if (f) {
      f.append(s.slice(at));
      t.replaceWith(f);
    }
  }
  return hit;
}
const mnMe = () => String(prof.handle || '').toLowerCase();
/* личный чат: собеседник первым, потом остальные друзья */
async function mnFriends(s) {
  const u = myUid();
  if (!u) return [];
  const x = SOC.open ? pairOther(SOC.open, u) : '',
    ids = Object.entries(SOC.fr)
      .filter(([, f]) => f.st === 'ok')
      .map(([id]) => pairOther(id, u))
      .sort((a, b) => (b === x) - (a === x));
  const r = [];
  if (x) await userGet(x);
  for (const id of ids) {
    const d = await userGet(id);
    if (!d || !d.handle) continue;
    const h = d.handle.toLowerCase(),
      n = String(d.name || d.handle);
    if (h.startsWith(s) || n.toLowerCase().startsWith(s))
      r.push({ n, s: '@' + d.handle, h: d.handle, p: mnAv(d, prOn(SV.pres[id]) ? SV.pres[id].st : 'off') });
    if (r.length >= 8) break;
  }
  return [...r, ...mnMore(s)];
}
{
  const say = $('chsay');
  if (say && !$('chmen')) {
    say.insertAdjacentHTML('afterbegin', '<div class="mnbox" id="chmen" hidden></div>');
    mnBind($('chmsg'), $('chmen'), mnFriends, {
      head: 'Friends',
      known: w => w === mnMe() || Object.values(USERC).some(x => x.d && String(x.d.handle || '').toLowerCase() === w)
    });
  }
}
/* ник в личном чате ведёт в профиль; ваше сообщение подсвечивается у собеседника */
function msgsMentions() {
  const box = $('chm');
  if (!box) return;
  const me = mnMe();
  for (const el of box.querySelectorAll('.chm[data-mid]')) {
    if (el._mn) continue;
    el._mn = 1;
    const t = el.querySelector('.chtx');
    if (t && t.textContent.includes('@') && mnDeco(t, () => 'p', me) && !el.classList.contains('me')) el.classList.add('men');
  }
}
$('chb2').addEventListener('click', async e => {
  const b = e.target.closest('[data-mnh]');
  if (!b) return;
  e.stopPropagation();
  const uid = await handleUid(b.dataset.mnh.toLowerCase());
  if (uid) pubOpen(uid);
  else toast(tr('Not found'));
});
/* красная точка в списке чатов, если в новом сообщении ваш ник */
function chatsMentions() {
  const me = mnMe();
  if (!me) return;
  for (const row of document.querySelectorAll('#chats [data-chopen]')) {
    const c = SOC.chats[row.dataset.chopen],
      d = row.querySelector('.undot');
    if (
      d &&
      c &&
      c.last &&
      new RegExp('(^|[\\s(])@' + me.replace(/[.]/g, '\\.') + '(?![\\w.])', 'i').test(String(c.last.text || ''))
    )
      d.classList.add('men');
  }
}
/* комната: имена без пробелов (Вася_Пупкин), подсветка и уведомление, если позвали вас */
{
  const nm = s =>
      String(s || '')
        .trim()
        .replace(/\s+/g, '_'),
    meN = () => nm(RM.me && RM.me.name).toLowerCase();
  const ppl = () => [...RM.peers.values()].filter(p => p && p.name).map(p => p.name);
  /* поле чата появляется только в комнате: подсказка подключается, когда оно получает фокус */
  const bind = () => {
    const t = $('rmtext'),
      form = $('rmform');
    if (!t || !form || t._mn) return;
    t._mn = 1;
    if (!form.querySelector('.mnbox')) form.insertAdjacentHTML('afterbegin', '<div class="mnbox" hidden></div>');
    mnBind(
      t,
      form.querySelector('.mnbox'),
      async s =>
        ppl()
          .filter(n => nm(n).toLowerCase().startsWith(s))
          .map(n => ({ n, h: nm(n), s: '@' + nm(n), p: mnAv({ name: n }, 'on') })),
      { known: w => w === meN() || ppl().some(n => nm(n).toLowerCase() === w) }
    );
  };
  document.addEventListener('focusin', e => {
    if (e.target.id === 'rmtext') bind();
  });
  /* уведомляем только о новых сообщениях, не о тех, что были до открытия страницы */
  let seen = Date.now() - 2000;
  rmChatDraw = (f =>
    function () {
      const r = f.apply(this, arguments);
      const L = $('rmmsgs');
      if (!L) return r;
      const me = meN(),
        names = new Set(ppl().map(n => nm(n).toLowerCase()));
      if (me) names.add(me);
      const lis = L.querySelectorAll('li:not(.rmempty)');
      RM.chat.forEach((m, i) => {
        const li = lis[i],
          p = li && li.querySelector('p');
        if (!p || !p.textContent.includes('@')) return;
        if (mnDeco(p, w => (names.has(w) ? 'n' : ''), me) && m.pid !== (RM.me && RM.me.pid)) {
          li.classList.add('men');
          if ((+m.at || 0) > seen && (!RM.chatOpen || $('rmv').hidden || document.hidden))
            toast(trf('{name} mentioned you', { name: m.name }));
        }
      });
      const l = RM.chat[RM.chat.length - 1];
      if (l) seen = Math.max(seen, +l.at || 0);
      return r;
    })(rmChatDraw);
}
/* сервер, группа и ветка: участники, роли, @all */
function mnServer(s) {
  const R = Object.keys(SV.mem[SV.sid] || {})
    .map(u => [u, svU(u)])
    .filter(([, d]) => d.handle && d.handle !== '?')
    .filter(([, d]) => d.handle.toLowerCase().startsWith(s) || String(d.name || '').toLowerCase().startsWith(s))
    .sort((a, b) => (svSt(a[0]) === 'off') - (svSt(b[0]) === 'off'))
    .map(([u, d]) => ({ n: d.name || d.handle, h: d.handle, s: '@' + d.handle, p: mnAv(d, svSt(u)) }));
  return [
    ...R,
    ...(svCan('msg') && ['all', tr('everyone')].some(x => x.startsWith(s)) ? [{ h: 'all', s: tr('Everyone in this channel'), x: 1 }] : []),
    ...svRoleMenu(s).map(h => ({ h, s: tr('Role'), x: 1 })),
    ...mnMore(s)
  ];
}
const mnSvKnown = w =>
  w === 'all' || !!svRoleBy(SV.sid, w) || Object.keys(SV.mem[SV.sid] || {}).some(u => String(svU(u).handle || '').toLowerCase() === w);
mnBind($('svt'), $('svmen'), mnServer, { known: mnSvKnown });
/* поле ветки появляется вместе с ней */
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.id !== 'svtht' || t._mn) return;
  t._mn = 1;
  t.parentNode.insertAdjacentHTML('afterbegin', '<div class="mnbox" hidden></div>');
  mnBind(t, t.parentNode.firstChild, mnServer, { known: mnSvKnown });
});
