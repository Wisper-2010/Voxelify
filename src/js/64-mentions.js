/* ─── Упоминания @ник ─── */
/* ================= #упоминания: @ник в личных чатах, @имя в комнатах ================= */
/* подсказка под полем: стрелки выбирают, Tab и Enter вставляют, Esc закрывает */
function mnBind(inp, box, list, word) {
  let L = [],
    k = 0,
    n = 0;
  const q = () => {
    const m = inp.value.slice(0, inp.selectionStart).match(/(?:^|[\s(])@([^\s@]{0,30})$/);
    return m ? m[1].toLowerCase() : null;
  };
  const draw = () => {
    box.innerHTML = L.map(
      (x, i) =>
        `<button type="button" data-mi="${i}"${i === k ? ' class="on"' : ''}><b>${esc(x.n)}</b>${x.s ? ` <small>${esc(x.s)}</small>` : ''}</button>`
    ).join('');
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
    const r = (await list(s)).slice(0, 6);
    if (me !== n) return;
    L = r;
    k = 0;
    draw();
  };
  const put = i => {
    const x = L[i];
    if (!x) return;
    const p = inp.selectionStart,
      pre = inp.value.slice(0, p).replace(/@[^\s@]*$/, '@' + word(x) + ' ');
    inp.value = pre + inp.value.slice(p);
    inp.setSelectionRange(pre.length, pre.length);
    box.hidden = true;
    L = [];
    inp.focus();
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
      if (box.hidden || !L.length) return;
      const st = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        st();
        k = (k + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length;
        draw();
      } else if (e.key === 'Tab' || e.key === 'Enter') {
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
  for (const id of ids) {
    const d = await userGet(id);
    if (!d || !d.handle) continue;
    const h = d.handle.toLowerCase(),
      n = String(d.name || d.handle);
    if (h.startsWith(s) || n.toLowerCase().startsWith(s)) r.push({ n, s: '@' + d.handle, h: d.handle });
    if (r.length >= 6) break;
  }
  return r;
}
{
  const say = $('chsay');
  if (say && !$('chmen')) {
    say.insertAdjacentHTML('afterbegin', '<div class="mnbox" id="chmen" hidden></div>');
    mnBind($('chmsg'), $('chmen'), mnFriends, x => x.h);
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
          .map(n => ({ n, h: nm(n) })),
      x => x.h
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
/* сервер и группа: стрелки выбирают, Tab и Enter вставляют выбранного */
{
  const t = $('svt'),
    b = $('svmen');
  if (t && b)
    t.addEventListener(
      'keydown',
      e => {
        if (b.hidden) return;
        const L = [...b.querySelectorAll('button')];
        if (!L.length) return;
        let i = L.findIndex(x => x.classList.contains('on'));
        if (i < 0) i = 0;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopImmediatePropagation();
          i = (i + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length;
          L.forEach((x, j) => x.classList.toggle('on', j === i));
        } else if (e.key === 'Tab' || e.key === 'Enter') {
          e.preventDefault();
          e.stopImmediatePropagation();
          L[i].click();
        }
      },
      true
    );
}
