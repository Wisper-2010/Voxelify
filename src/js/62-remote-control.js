/* ─── Новые сообщения, свой вид песни, удалённое управление, звуки звонка ─── */
/* #группы создаются прямо в чатах */
{
  const h = document.querySelector('#chlst .chlh') || document.querySelector('.chlh');
  if (h) h.insertAdjacentHTML('beforeend', `<button class="tg" id="chgn">${ico('users')} ${esc(tr('New group'))}</button>`);
  if ($('chgn'))
    $('chgn').onclick = () => {
      if (!Object.values(SOC.fr).some(f => f.st === 'ok')) {
        SOC.tab = 'friends';
        chatsDraw();
      }
      grMake();
    };
}

/* #сообщения: время внутри облачка, мои справа */
/* мои сообщения справа, время внутри облачка */
function svMsgsMine() {
  const L = $('svl');
  if (!L || !SV.cid) return;
  const M = new Map(SV.msgs.map(m => [m.id, m]));
  for (const el of L.children) {
    const m = el.dataset && M.get(el.dataset.m);
    if (!m || el.classList.contains('svjr')) continue;
    el.classList.toggle('me', m.from === SV.uid);
    el.classList.toggle('bare', !!(m.stk || m.img || m.gif) && !m.text);
    const b = el.children[1];
    /* у одинокой картинки время лежит на ней самой, в углу */
    if (b && !b.querySelector('.svbt'))
      ((el.classList.contains('bare') && b.querySelector(':scope>.chimg,:scope>.chgifm')) || b).insertAdjacentHTML(
        'beforeend',
        `<small class="svbt">${esc(new Date(+m.at || 0).toLocaleTimeString(document.documentElement.lang || undefined, { hour: '2-digit', minute: '2-digit' }))}</small>`
      );
  }
}

/* #новое сообщение въезжает, а остальные сдвигаются вверх */
const SMD = 300;
function smIn(box, key, msgs, at) {
  if (!box) return;
  const last = msgs[msgs.length - 1],
    o = box._sm;
  if (!o || o.key !== key) {
    box._sm = { key, ids: new Set(msgs.map(m => m.id)), n: msgs.length, an: [] };
    return;
  }
  const me = myUid(),
    neu = last && o.n && !o.ids.has(last.id) && Date.now() - (+last.at || 0) < 15000;
  for (const m of msgs) o.ids.add(m.id);
  o.n = msgs.length || o.n;
  if (!last) return;
  if (neu) {
    o.id = last.id;
    o.t0 = performance.now();
    if (last.from === me) box.scrollTop = box.scrollHeight;
  }
  if (!o.id || o.id !== last.id) return;
  const t = performance.now() - o.t0;
  if (t >= SMD || rmQ.matches || (typeof SAVER !== 'undefined' && SAVER) || !box.animate || !box.clientHeight) return;
  for (const a of o.an)
    try {
      a.cancel();
    } catch (e) {}
  o.an = [];
  if (box.scrollHeight - box.scrollTop - box.clientHeight > 6) return;
  const el = [...box.children].reverse().find(x => at(x) === o.id);
  if (!el) return;
  const p = el.previousElementSibling,
    h = p ? el.offsetTop + el.offsetHeight - p.offsetTop - p.offsetHeight : el.offsetHeight,
    E = { duration: SMD, easing: 'cubic-bezier(.2,.8,.25,1)' },
    mine = last.from === me;
  if (box.scrollHeight > box.clientHeight + 2)
    for (let q = p, i = 0; q && i < 30; q = q.previousElementSibling, i++)
      o.an.push(q.animate([{ transform: `translateY(${h}px)` }, { transform: 'none' }], E));
  el.style.transformOrigin = mine ? '100% 100%' : '0 100%';
  o.an.push(
    el.animate(
      [
        { transform: `translate(${mine ? 24 : -24}px,${Math.min(h, 60)}px) scale(.92)`, opacity: 0 },
        { opacity: 1, offset: 0.6 },
        { transform: 'none', opacity: 1 }
      ],
      E
    )
  );
  for (const a of o.an) a.currentTime = t;
}

/* ---------- Цвета молнии, курсора и перелива: жёлтый остаётся жёлтым ---------- */
applyTheme = (f =>
  function () {
    const r = f.apply(this, arguments);
    document.documentElement.classList.toggle('yel', hueYel(hexHue(AC)));
    return r;
  })(applyTheme);
/* иконка перекрашивается по точкам: молния берёт сам цвет неона, фон — соседний */
function icoTint(p, H) {
  const bh = (H + (H >= 100 && H < 260 ? 30 : 330)) % 360,
    hs = (h, s, l) => {
      const q = s * Math.min(l, 1 - l),
        v = n => {
          const k = (n + h / 30) % 12;
          return (l - q * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
        };
      return [v(0), v(8), v(4)];
    };
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const r = p[i] / 255,
      g = p[i + 1] / 255,
      b = p[i + 2] / 255,
      x = Math.max(r, g, b),
      n = Math.min(r, g, b),
      l = (x + n) / 2,
      d = x - n,
      s = d ? d / (1 - Math.abs(2 * l - 1)) : 0,
      c = hs(l > 0.46 ? H : bh, Math.min(1, s), l);
    p[i] = c[0];
    p[i + 1] = c[1];
    p[i + 2] = c[2];
  }
}
function logoTint() {
  const i = document.querySelector('header #logo img');
  if (!i) return;
  if (!i._o) i._o = i.src;
  const d = favHue(),
    u = thNow() ? thIco(thNow()) : d ? favMap.get(d) : i._o;
  if (u && i.src !== u) i.src = u;
}
favTint = (f =>
  function () {
    const r = f.apply(this, arguments);
    logoTint();
    return r;
  })(favTint);
setInterval(() => {
  if (!document.hidden && cfg.lshim === 'shim')
    try {
      favTint();
    } catch (e) {}
}, 140);

/* ---------- Свой вид у каждой песни: фон, шрифт, курсор, кнопки и визуализатор меняются, пока она играет ---------- */
const LOOK = [
    'vbg',
    'vbgbr',
    'vbgsp',
    'vbgneon',
    'font',
    'viz',
    'vzh',
    'vzs',
    'bshape',
    'bsize',
    'bplay',
    'dens',
    'cur',
    'csize'
  ],
  LKALL = [...NEON, ...LOOK];
let LKT = null;
function lookOff() {
  if (!LKB) return false;
  for (const k in LKA) if (cfg[k] === LKA[k]) cfg[k] = LKB[k];
  LKA = LKB = null;
  return true;
}
function trackLook(t) {
  if (sheetOpen) return;
  const o = (t && (tracks.find(x => x.id === t.id) || t).look) || null;
  if (!o && !LKB) return;
  const was = JSON.stringify(pick(cfg, LOOK));
  lookOff();
  if (o) {
    LKA = {};
    LKB = {};
    for (const k of LOOK)
      if (k in o) {
        LKA[k] = o[k];
        LKB[k] = cfg[k];
        cfg[k] = o[k];
      }
  }
  if (JSON.stringify(pick(cfg, LOOK)) === was) return;
  applyLook();
  applyAudio();
  syncSet();
  curKick();
}
setNeon = (f =>
  function (t) {
    const r = f.apply(this, arguments);
    try {
      trackLook(t);
    } catch (e) {}
    return r;
  })(setNeon);
function lookFor(t) {
  LKT = t;
  stOpen('col');
}
async function lookReset(t) {
  delete t.look;
  delete t.neon;
  hc.delete(t);
  await saveMeta(t);
  const c = queue[idx];
  if (c && c.id === t.id) {
    curNeon = null;
    trackLook(t);
    applyTheme();
    rainbowSync();
  }
  draw();
}

/* ---------- Удалённое управление: друг управляет моим экраном, только если я сам разрешил ----------
   Как это идёт: просьба → окно «Разрешить?» в программе хозяина экрана → мышь и клавиши по каналу звонка → программа.
   Заканчивается вместе с показом экрана, звонком, клавишей F8 или кнопкой на полоске. */
Object.assign(IC, {
  rc: '<rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M9.5 6.8l6.4 2.7-2.7 1-1.1 2.7z"/><path d="M8 20.5h8"/>'
});
const RC = { me: '', by: '', want: '', wt: 0, busy: false, mt: 0, mq: null, bt: 0 };
const RCD = window.vxDesk && vxDesk.ctl && vxDesk.platform === 'win32' ? vxDesk.ctl : null;
/* могу ли я отдать управление: программа для Windows и показан весь экран, а не одно окно */
function rcCan() {
  try {
    return !!(RCD && ME.scr && ME.scr.getVideoTracks()[0].getSettings().displaySurface === 'monitor');
  } catch (e) {
    return false;
  }
}
const rcName = u => String(svU(u).name || '?').slice(0, 40),
  rcPeer = () => SVV.pcs.get(RC.me),
  rcSend = m => {
    const p = rcPeer();
    if (p) rpSend(p, { t: 'rc', a: 'i', ...m });
  };
const rcFig = () => (RC.me ? [...$('svsg').children].find(f => f.dataset.wk === RC.me + '-s') : null);
/* сообщения об управлении от другого человека */
function rcMsg(p, m) {
  const u = String(p.id || '').replace(/^s:/, '');
  if (!SVV.ch || SVV.pcs.get(u) !== p) return;
  if (m.a === 'ask') {
    if (!rcCan() || RC.by || RC.busy) {
      rpSend(p, { t: 'rc', a: 'no' });
      return;
    }
    RC.busy = true;
    RCD.ask({ by: u, name: rcName(u) })
      .then(ok => {
        RC.busy = false;
        if (ok && SVV.pcs.get(u) === p && rcCan()) {
          RC.by = u;
          rpSend(p, { t: 'rc', a: 'ok' });
        } else {
          if (ok) RCD.end();
          rpSend(p, { t: 'rc', a: 'no' });
        }
      })
      .catch(() => {
        RC.busy = false;
        rpSend(p, { t: 'rc', a: 'no' });
      });
  } else if (m.a === 'i') {
    if (RC.by === u && RCD) RCD.input({ by: u, k: m.k, x: m.x, y: m.y, b: m.b, c: m.c, v: m.v });
  } else if (m.a === 'ok') {
    if (RC.want !== u) {
      rpSend(p, { t: 'rc', a: 'end' });
      return;
    }
    rcWant('');
    rcStart(u);
  } else if (m.a === 'no') {
    if (RC.want !== u) return;
    rcWant('');
    toast(trf('{name} did not allow control', { name: rcName(u) }));
  } else if (m.a === 'end') {
    if (RC.by === u) {
      RC.by = '';
      if (RCD) RCD.end();
    }
    if (RC.me === u) rcStop(true);
    if (RC.want === u) rcWant('');
  }
}
function rcWant(u) {
  clearTimeout(RC.wt);
  RC.want = u;
  if (u)
    RC.wt = setTimeout(() => {
      RC.want = '';
      svvBar();
    }, 70000);
  svvBar();
}
function rcAsk(u) {
  const p = SVV.pcs.get(u);
  if (!p) return;
  if ($('svst').hidden) svvStage();
  rcWant(u);
  rpSend(p, { t: 'rc', a: 'ask' });
  toast(trf('Asked {name} for control. Waiting for the answer', { name: rcName(u) }));
}
function rcStart(u) {
  RC.me = u;
  RC.bt = 0;
  ptSet(false);
  if ($('svst').hidden) svvStage();
  SVV.focus = u + '-s';
  svvDraw();
  if (RCD && RCD.grab) RCD.grab(true);
  toast(trf('You are controlling the computer of {name}. F8 ends it', { name: rcName(u) }));
}
function rcStop(told) {
  if (!RC.me) return;
  const p = rcPeer(),
    f = rcFig();
  RC.me = '';
  RC.bt = 0;
  RC.mq = null;
  clearTimeout(RC.mt);
  RC.mt = 0;
  if (p && !told) rpSend(p, { t: 'rc', a: 'end' });
  if (RCD && RCD.grab) RCD.grab(false);
  if (f) {
    f.classList.remove('rcf');
    const b = f.querySelector('.rcbar');
    if (b) b.remove();
    if (document.fullscreenElement === f) document.exitFullscreen().catch(() => {});
  }
  document.documentElement.classList.remove('ptov');
  curKick();
  svvBar();
  toast(tr('Control has ended'));
}
if (RCD && RCD.onEnd)
  RCD.onEnd(() => {
    const p = SVV.pcs.get(RC.by);
    RC.by = '';
    if (p) rpSend(p, { t: 'rc', a: 'end' });
  });
/* полоска на экране, которым я управляю, и конец управления, когда экран или человек пропали */
function rcDraw() {
  if (RC.by && (!SVV.pcs.has(RC.by) || !rcCan())) {
    const p = SVV.pcs.get(RC.by);
    RC.by = '';
    if (RCD) RCD.end();
    if (p) rpSend(p, { t: 'rc', a: 'end' });
  }
  if (!RC.me) return;
  const f = rcFig();
  if (!f || !rcPeer()) {
    rcStop(false);
    return;
  }
  f.classList.add('rcf');
  if (!f.querySelector('.rcbar')) {
    const d = document.createElement('div');
    d.className = 'rcbar';
    d.innerHTML = `<b>${esc(rcName(RC.me))}</b><button class="tg" data-rc="fs" aria-label="${esc(tr('Full screen'))}" title="${esc(tr('Full screen'))}">${ico('max')}</button><button class="tg" data-rc="end">${esc(tr('End control'))}</button>`;
    f.appendChild(d);
  }
}
/* закончить удалённое управление */
function svvLeaveControl() {
  const p = SVV.pcs.get(RC.by);
  if (RC.by) {
    RC.by = '';
    if (RCD) RCD.end();
    if (p) rpSend(p, { t: 'rc', a: 'end' });
  }
  rcStop(false);
  rcWant('');
}
/* если друг просто пропал, окно голоса может быть закрыто и не перерисовываться: проверяем сами */
setInterval(() => {
  if (RC.by || RC.me)
    try {
      rcDraw();
    } catch (e) {}
}, 1000);
/* попросить управление чужим экраном или закончить его */
function svvControl(b) {
  if (RC.me) {
    rcStop(false);
    return;
  }
  if (RC.want) return;
  const L = [...SVV.pcs].filter(([, p]) => p.st.s && p.st.r).map(([u]) => u);
  if (!L.length) {
    toast(tr('Control works only when a friend shares the whole screen from the Voxelify program for Windows'));
    return;
  }
  if (L.length === 1) {
    rcAsk(L[0]);
    return;
  }
  const r = b.getBoundingClientRect();
  showMenu(
    r.left,
    r.bottom + 4,
    L.map(u => ({ ic: 'rc', l: rcName(u), f: () => rcAsk(u) }))
  );
}
/* мышь: место на видео переводится в доли экрана от 0 до 1 */
const rcHit = e => {
  const f = RC.me && e.target.closest && e.target.closest('#svsg figure.rcf');
  return f && !e.target.closest('.rcbar') ? f : null;
};
const rcEat = e => {
  if (e.cancelable) e.preventDefault();
  e.stopImmediatePropagation();
};
function rcXY(e) {
  const f = rcFig(),
    v = f && f.querySelector('video');
  if (!v) return null;
  const p = ptXY(v, e),
    c = n => +Math.max(0, Math.min(1, n)).toFixed(5);
  return { x: c(p.x), y: c(p.y), in: p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 };
}
function rcMove(p) {
  RC.mq = p;
  if (RC.mt) return;
  RC.mt = setTimeout(() => {
    RC.mt = 0;
    if (RC.mq) rcSend({ k: 'm', x: RC.mq.x, y: RC.mq.y });
    RC.mq = null;
  }, 16);
}
/* e.buttons говорит, какие кнопки держатся сейчас; шлём только разницу с тем, что уже отправлено */
function rcBtn(e, p, up) {
  [1, 4, 2].forEach((w, b) => {
    const on = !up && !!(e.buttons & w),
      was = !!(RC.bt & (1 << b));
    if (on === was || (on && !p.in)) return;
    RC.mq = null;
    RC.bt ^= 1 << b;
    rcSend({ k: on ? 'd' : 'u', b, x: p.x, y: p.y });
  });
}
for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'])
  addEventListener(
    n,
    e => {
      if (!RC.me || !(RC.bt || rcHit(e))) return;
      const p = rcXY(e);
      if (!p) return;
      if (n === 'pointermove') e.stopPropagation();
      else rcEat(e);
      if (n === 'pointerdown' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
      rcBtn(e, p, n === 'pointercancel');
      if (n === 'pointermove' && (p.in || RC.bt)) rcMove(p);
    },
    true
  );
for (const n of ['mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'touchstart', 'touchmove'])
  addEventListener(
    n,
    e => {
      if (rcHit(e)) rcEat(e);
    },
    { capture: true, passive: false }
  );
addEventListener(
  'wheel',
  e => {
    if (!rcHit(e)) return;
    rcEat(e);
    const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1,
      c = v => Math.round(Math.max(-1200, Math.min(1200, v * k)));
    rcSend({ k: 'w', x: c(e.deltaX), y: c(e.deltaY) });
  },
  { capture: true, passive: false }
);
addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('[data-rc]');
    if (!b) return;
    rcEat(e);
    if (b.dataset.rc === 'end') {
      rcStop(false);
      return;
    }
    const f = b.closest('figure');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else
      f.requestFullscreen()
        .then(() => {
          if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().catch(() => {});
        })
        .catch(() => {});
  },
  true
);
/* клавиши: всё, кроме F8 и набора текста в самом Voxelify, уходит на управляемый экран */
window.rcKey = e => {
  if (!RC.me) return false;
  if (e.code === 'F8') {
    if (e.type === 'keydown') rcStop(false);
    return true;
  }
  const g = e.target;
  if (g && (/^(INPUT|TEXTAREA|SELECT)$/.test(g.tagName) || g.isContentEditable)) return false;
  rcSend({
    k: e.type === 'keydown' ? 'kd' : 'ku',
    c: String(e.code || '').slice(0, 20),
    v: e.key && [...e.key].length === 1 ? e.key : ''
  });
  return true;
};
addEventListener('blur', () => {
  if (RC.me) {
    RC.bt = 0;
    rcSend({ k: 'up' });
  }
});
/* справка */
{
  const G = {
    'en': [
      'Remote control',
      'A friend in a voice channel can control your computer. You share the whole screen from the Voxelify program for Windows, the friend presses the screen-with-cursor button, and you press “Allow”. A strip at the top shows who is in control. F8 or “Stop” ends it at once; it also ends with the share. Allow only people you trust, and never open bank pages or passwords while someone is in control.'
    ],
    'ru': [
      'Удалённое управление',
      'Друг в голосовом канале может управлять вашим компьютером. Вы показываете весь экран из программы Voxelify для Windows, друг нажимает кнопку с экраном и курсором, а вы нажимаете «Разрешить». Полоска сверху показывает, кто управляет. F8 или «Остановить» сразу всё прекращает, и конец показа экрана тоже. Разрешайте только тем, кому доверяете, и не открывайте в это время банк и пароли.'
    ],
    'fr': [
      'Contrôle à distance',
      'Un ami dans un salon vocal peut contrôler votre ordinateur. Partagez tout l’écran depuis le programme Voxelify pour Windows, l’ami appuie sur le bouton écran avec curseur et vous appuyez sur « Autoriser ». Une barre en haut montre qui contrôle. F8 ou « Arrêter » y met fin aussitôt, tout comme la fin du partage. N’autorisez que des personnes de confiance et n’ouvrez ni banque ni mots de passe pendant ce temps.'
    ],
    'zh': [
      '远程控制',
      '语音频道里的好友可以控制你的电脑。你用 Windows 版 Voxelify 共享整个屏幕，好友点击带光标的屏幕按钮，然后由你点击“允许”。顶部的条会显示谁在控制。按 F8 或“停止”会立即结束，停止共享时也会结束。只允许你信任的人，期间不要打开银行页面或密码。'
    ],
    'ja': [
      'リモート操作',
      'ボイスチャンネルの友だちがあなたのパソコンを操作できます。Windows 版 Voxelify から画面全体を共有し、友だちがカーソル付きの画面ボタンを押し、あなたが「許可」を押します。上のバーに操作中の人が表示されます。F8 か「停止」ですぐに終わり、共有を終えたときも終わります。信頼できる人だけに許可し、その間は銀行のページやパスワードを開かないでください。'
    ],
    'ko': [
      '원격 제어',
      '음성 채널의 친구가 내 컴퓨터를 제어할 수 있습니다. Windows용 Voxelify 프로그램에서 전체 화면을 공유하고, 친구가 커서가 있는 화면 버튼을 누르면 내가 ‘허용’을 누릅니다. 위쪽 막대에 누가 제어하는지 표시됩니다. F8이나 ‘중지’를 누르면 바로 끝나고 공유를 끝내도 종료됩니다. 믿을 수 있는 사람에게만 허용하고 그동안 은행이나 비밀번호를 열지 마세요.'
    ],
    'hy': [
      'Հեռակառավարում',
      'Ձայնային ալիքի ընկերը կարող է կառավարել ձեր համակարգիչը։ Դուք ցույց եք տալիս ամբողջ էկրանը Windows-ի Voxelify ծրագրից, ընկերը սեղմում է կուրսորով էկրանի կոճակը, իսկ դուք՝ «Թույլատրել»։ Վերևի շերտը ցույց է տալիս, թե ով է կառավարում։ F8-ը կամ «Կանգնեցնել»-ը անմիջապես ավարտում է այն, ինչպես նաև ցուցադրման ավարտը։ Թույլատրեք միայն նրանց, ում վստահում եք, և այդ ընթացքում մի բացեք բանկը կամ գաղտնաբառերը։'
    ],
    'es': [
      'Control remoto',
      'Un amigo en un canal de voz puede controlar tu ordenador. Compartes toda la pantalla desde el programa Voxelify para Windows, tu amigo pulsa el botón de pantalla con cursor y tú pulsas «Permitir». Una barra arriba muestra quién controla. F8 o «Detener» lo termina al instante, igual que dejar de compartir. Permite solo a personas de confianza y no abras el banco ni contraseñas mientras tanto.'
    ],
    'nl': [
      'Bediening op afstand',
      'Een vriend in een spraakkanaal kan je computer bedienen. Je deelt het hele scherm vanuit het Voxelify-programma voor Windows, je vriend drukt op de knop met scherm en cursor en jij drukt op ‘Toestaan’. Een balk bovenaan laat zien wie bedient. F8 of ‘Stoppen’ beëindigt het meteen, net als stoppen met delen. Sta dit alleen toe aan mensen die je vertrouwt en open ondertussen geen bank of wachtwoorden.'
    ],
    'ka': [
      'დისტანციური მართვა',
      'ხმოვან არხში მყოფ მეგობარს შეუძლია თქვენი კომპიუტერის მართვა. თქვენ აზიარებთ მთელ ეკრანს Windows-ის Voxelify პროგრამიდან, მეგობარი აჭერს ეკრანისა და კურსორის ღილაკს, თქვენ კი აჭერთ „ნებართვას“. ზედა ზოლი აჩვენებს, ვინ მართავს. F8 ან „შეჩერება“ მაშინვე ასრულებს მას, ისევე როგორც გაზიარების დასრულება. ნება დართეთ მხოლოდ სანდო ადამიანებს და ამ დროს ნუ გახსნით ბანკს ან პაროლებს.'
    ],
    'ar': [
      'التحكم عن بُعد',
      'يمكن لصديق في قناة صوتية التحكم في حاسوبك. شارك الشاشة كاملة من برنامج Voxelify لنظام Windows، ثم يضغط صديقك زر الشاشة مع المؤشر، وتضغط أنت «سماح». يعرض الشريط في الأعلى من يتحكم. مفتاح F8 أو «إيقاف» ينهي ذلك فورًا، وكذلك إنهاء المشاركة. اسمح فقط لمن تثق بهم ولا تفتح البنك أو كلمات المرور أثناء ذلك.'
    ]
  };
  for (const l in G) if (GD[l]) GD[l].push(['rc', G[l][0], [G[l][1]]]);
}

/* #звуки звонка: вам звонят, вы ждёте ответа, звонок закончен. Если файл не загрузился, остаются простые гудки */
const CSN = { in: ['sounds/call_in.mp3', 1.3], out: ['sounds/call_out.mp3', 2.2], end: ['sounds/call_end.mp3', 0.45] },
  CSB = {};
const csGet = k =>
  CSB[k] ||
  (CSB[k] = fetch(CSN[k][0])
    .then(r => {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    })
    .catch(e => {
      delete CSB[k];
      throw e;
    }));
async function csPlay(ac, k, loop) {
  const b = await ac.decodeAudioData((await csGet(k)).slice(0));
  if (ac.state === 'closed') return null;
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = b;
  s.loop = !!loop;
  g.gain.value = CSN[k][1];
  s.connect(g).connect(ac.destination);
  voEar(ac);
  s.start();
  return s;
}
ringOn = (old =>
  function (kind) {
    ringOff();
    /* «Не беспокоить»: окно звонка видно, но мелодии нет */
    if (kind === 'in' && ntQuiet()) return;
    const k = kind === 'in' ? 'in' : 'out';
    let ac;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return;
    }
    const me = (CALL.ring = { ac, iv: 0 });
    csPlay(ac, k, true).catch(() => {
      if (CALL.ring === me) old(kind);
    });
  })(ringOn);
/* конец звонка слышен, только если звонок правда был; звук отключается вместе со звуком входящих */
callEnd = (old =>
  function () {
    if (CALL.id && VO.ring)
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        csPlay(ac, 'end')
          .then(s => {
            if (s) s.onended = () => ac.close();
          })
          .catch(() => ac.close());
      } catch (e) {}
    return old.apply(this, arguments);
  })(callEnd);
