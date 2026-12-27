/* ─── Фоны приложения, режим показа, перетаскивание песен ─── */
/* #фоны приложения: фиолетовый город или матрица, картинка для широких экранов и для высоких */
{
  const VW = ['city', 'matrix', 'synth', 'cyber', 'space', 'sakura', 'snow', 'ocean', 'forest', 'isles', 'room', 'arcade'];
  try {
    localStorage.removeItem('voxelify-beats');
  } catch (e) {}
  if (cfg.vbg === undefined) {
    cfg.vbg = 'a-city';
    persist();
  }
  if (cfg.vbg && !VW.includes(cfg.vbg) && !/^(a-[a-z]+|own(-\w+)?)$/.test(cfg.vbg)) cfg.vbg = '';
  /* старая отметка «стоит свой фон» больше не нужна */
  if (cfg.vbgo && !cfg.vbg) cfg.vbg = 'own';
  delete cfg.vbgo;
  const at = $('vbfld') || $('dnfld');
  if (at && !$('vwfld'))
    at.insertAdjacentHTML(
      'afterend',
      `<div class="fld" id="vwfld"><span>${esc(tr('Background'))}</span><div class="seg" id="vwseg">${[
        ['', ' '],
        ['city', 'City'],
        ['matrix', 'Matrix'],
        ['synth', 'Synthwave'],
        ['cyber', 'Cyberpunk'],
        ['space', 'Space'],
        ['sakura', 'Sakura garden'],
        ['snow', 'Snowy mountains'],
        ['ocean', 'Deep ocean'],
        ['forest', 'Magic forest'],
        ['isles', 'Floating islands'],
        ['room', 'Night room'],
        ['arcade', 'Retro arcade']
      ]
        .map(([k, n]) => `<button data-v="${k}"><span>${esc(tr(n))}</span></button>`)
        .join('')}</div></div>`
    );
  let thWas = null; // тема и её цвет при прошлой проверке
  window.vwApply = function () {
    if (cfg.sakown && cfg.sakown !== cfg.vbg) cfg.sakown = '';
    const th = thNow(),
      key = th + thCol();
    if (thWas !== key) {
      /* название в шапке и в заголовке окна */
      document.querySelector('header h1 .tt').textContent = appName();
      document.title = document.title.replace(/[^ ]*$/, appName());
      thWas = key;
      applyTheme();
      rainbowSync();
      favTint();
      /* в программе для компьютера меняется и значок окна */
      if (window.vxDesk && vxDesk.icon) vxDesk.icon(th ? thIco(th) : '');
    }
    let el = $('vxbg');
    if (!el) {
      $('bgl').insertAdjacentHTML('afterend', '<div id="vxbg" aria-hidden="true"></div>');
      el = $('vxbg');
    }
    el.className = cfg.vbg ? 'vw-' + cfg.vbg : '';
    el.hidden = !cfg.vbg;
    if (cfg.vbg) document.documentElement.classList.add('hasbg');
    const s = $('vwseg');
    if (s) s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (cfg.vbg || '')));
  };
  applyLook = (f =>
    function () {
      const r = f.apply(this, arguments);
      vwApply();
      return r;
    })(applyLook);
  $('vwseg').addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    vwSet(b.dataset.v);
    persist();
    applyLook();
  });
  vwApply();
}
/* #консоль основателя: кто слушает прямо сейчас. Живая, пока открыта; только те, у кого включено «Показывать, что я слушаю» (ту же строку все видят в их профиле) */
const ADLN = { un: null, list: [], tm: 0 };
const adlnAgo = at => {
  const m = Math.round((Date.now() - (+at || 0)) / 60000);
  return m < 1 ? tr('just now') : trf('{n} min ago', { n: m });
};
function adlnStop() {
  if (ADLN.un) {
    try {
      ADLN.un();
    } catch (e) {}
    ADLN.un = null;
  }
  clearInterval(ADLN.tm);
  ADLN.tm = 0;
}
function adlnStart() {
  if (!FB || !adcOwner()) return;
  adlnStop();
  try {
    ADLN.un = FB.db
      .collection('users')
      .where('ln.at', '>', Date.now() - 15 * 60000)
      .onSnapshot(
        s => {
          ADLN.list = s.docs.map(d => ({ uid: d.id, d: d.data() || {} }));
          for (const x of ADLN.list) {
            const y = ADC.list.find(z => z.uid === x.uid);
            if (y) y.d = { ...y.d, ln: x.d.ln };
          }
          if (!$('adc').hidden && !ADC.uid) adlnRedraw();
        },
        () => {}
      );
  } catch (e) {}
  /* «минут назад» и предел в 15 минут идут сами */
  ADLN.tm = setInterval(() => {
    if ($('adc').hidden) {
      adlnStop();
      return;
    }
    if (!ADC.uid) adlnRedraw();
  }, 30000);
}
function adlnRedraw() {
  const b = $('adcl'),
    t = b ? b.scrollTop : 0;
  adcDraw();
  if (b) b.scrollTop = t;
}
adcOpen = (f =>
  async function () {
    const r = await f.apply(this, arguments);
    if (!$('adc').hidden) adlnStart();
    return r;
  })(adcOpen);
adcDraw = (f =>
  function () {
    const r = f.apply(this, arguments);
    if (ADC.uid || $('adcq').value.trim()) return r;
    const box = $('adcl');
    if (!box || box.querySelector('.adln')) return r;
    const L = ADLN.list.filter(x => lnOf(x.d)).sort((a, b) => b.d.ln.at - a.d.ln.at),
      h =
        '<div class="adln">' +
        (L.length
          ? vxFold(
              'adln',
              tr('Listening now'),
              L.map(
                x =>
                `<button class="pplr adlnr" data-uid="${esc(x.uid)}">${avFr({ name: x.d.name || x.d.handle, col: x.d.col, av: x.d.av, frame: x.d.frame }, 36)}<span><b>${esc(x.d.name || x.d.handle || '')}</b><small class="ln">${esc(lnTxt(x.d.ln))}</small><small>${esc(adlnAgo(x.d.ln.at))}</small></span></button>`
              ),
              true
            )
          : `<p class="hint">${esc(tr('No one is listening right now'))}</p>`) +
        `<small class="hint">${esc(tr('Only people who show what they listen to on their profile'))}</small></div>`;
    const p = box.querySelector(':scope>p.hint');
    if (p) p.insertAdjacentHTML('afterend', h);
    else box.insertAdjacentHTML('afterbegin', h);
    return r;
  })(adcDraw);
/* в карточке человека: что он слушает */
adcCard = (f =>
  function () {
    const r = f.apply(this, arguments);
    const x = adcUser();
    if (!x || ADC.g || ADC.ed) return r;
    const live = ADLN.list.find(y => y.uid === x.uid),
      l = lnOf(live ? live.d : x.d),
      box = $('adcl');
    if (l && box && !box.querySelector('.adlnc')) {
      const p = box.querySelector('p.hint');
      const h = `<p class="pcnow adlnc">${ico('note')} <span>${esc(tr('Listening to'))}: ${esc(l.t)}${l.a ? ' — ' + esc(l.a) : ''} · ${esc(adlnAgo(l.at))}</span></p>`;
      if (p) p.insertAdjacentHTML('beforebegin', h);
      else box.insertAdjacentHTML('beforeend', h);
    }
    return r;
  })(adcCard);
/* #Escape: закрывает верхнее окно; если ничего не открыто, отменяет последнее действие, как Ctrl+Z (изменение настройки, пока они открыты, иначе выброшенную карточку) */
{
  const seen = el => !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden',
    others = () =>
      [
        ...document.querySelectorAll(
          '[role=dialog],[role=menu],#cm,.imgv,#wr,#padpop,#vxnew,#car,#rmv,#svd,#lyr,#ted,#sl,#on,#plp,#cp,#ask,#spm,#pld'
        )
      ].some(el => el !== $('sheet') && seen(el)) ||
      (typeof ft !== 'undefined' && ft.classList.contains('full'));
  /* подключён после всех остальных обработчиков Escape: если кто-то уже что-то закрыл, клавиша сюда не дойдёт */
  addEventListener(
    'keydown',
    e => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const t = e.target;
      if (
        t &&
        t.closest &&
        t.closest('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select,[contenteditable]')
      )
        return;
      if (others()) return;
      if (!$('set').hidden) {
        e.preventDefault();
        hideAnim($('set'));
        return;
      }
      if (typeof flwBack === 'function' && flwBack()) e.preventDefault();
    },
    true
  );
}
/* #«Для вас»: пустая полка не показывается совсем (и при новой отрисовке вкладки) */
drawDisc = (f =>
  function () {
    const r = f.apply(this, arguments);
    document.querySelectorAll('#list .dsec[data-dk]').forEach(el => {
      const l = discL[el.dataset.dk];
      if (l && !l.length) el.remove();
    });
    return r;
  })(drawDisc);
/* обложка, которую сервис не отдал, становится пластинкой */
document.addEventListener(
  'error',
  e => {
    const im = e.target;
    if (!im || im.tagName !== 'IMG') return;
    const c = im.closest('.rcard[data-rk]');
    if (!c) return;
    const t = (discL[c.dataset.rk] || [])[+c.dataset.ri];
    if (t) {
      t.cover = '';
      im.outerHTML = vinC(t, 132);
    } else im.remove();
  },
  true
);
/* #режим показа: для демонстрации и записи экрана. За курсором идёт свечение, каждое нажатие видно и обведено; Shift и движение мышью рисуют исчезающую линию, X затемняет всё, кроме места под курсором. D (или Настройки → Курсор и касания) включает и выключает */
const DM = { on: false, x: -999, y: -999, lines: [], cur: null, spot: 0, spotOn: false, hits: [], raf: 0, eat: false };
{
  const c = document.createElement('canvas');
  c.id = 'dmc';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const g = c.getContext('2d');
  let dpr = 1;
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    c.width = innerWidth * dpr;
    c.height = innerHeight * dpr;
  };
  size();
  addEventListener('resize', size);
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="dmb" hidden><b>${esc(tr('Presentation mode'))}</b><span>${esc(tr('Shift: draw · X: spotlight · D: off'))}</span></div>`
  );
  const kick = () => {
      if (!DM.raf) DM.raf = requestAnimationFrame(frame);
    },
    col = () => (typeof AC === 'string' ? AC : '#8b5cf6');
  function frame(now) {
    DM.raf = 0;
    const W = innerWidth,
      H = innerHeight,
      ac = col();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!DM.on) return;
    /* луч плавно появляется и гаснет */
    DM.spot += ((DM.spotOn ? 1 : 0) - DM.spot) * 0.2;
    if (DM.spot > 0.01) {
      g.fillStyle = `rgba(5,2,14,${0.68 * DM.spot})`;
      g.fillRect(0, 0, W, H);
      g.save();
      g.globalCompositeOperation = 'destination-out';
      const r = 130,
        gr = g.createRadialGradient(DM.x, DM.y, r * 0.55, DM.x, DM.y, r);
      gr.addColorStop(0, '#000');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(DM.x, DM.y, r, 0, 6.283);
      g.fill();
      g.restore();
    }
    /* что нажали: исчезающая обводка */
    DM.hits = DM.hits.filter(h => {
      const p = (now - h.t) / 1100;
      if (p >= 1) return false;
      const a = 1 - p,
        R = h.r;
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = ac;
      g.lineWidth = 3;
      g.shadowColor = ac;
      g.shadowBlur = 14;
      if (R) {
        g.beginPath();
        g.roundRect ? g.roundRect(R.x - 4, R.y - 4, R.w + 8, R.h + 8, 10) : g.rect(R.x - 4, R.y - 4, R.w + 8, R.h + 8);
        g.stroke();
      }
      const rr = 14 + 46 * (1 - Math.pow(1 - Math.min(1, p * 1.6), 3));
      g.globalAlpha = Math.max(0, 1 - p * 1.6);
      g.lineWidth = 4;
      g.beginPath();
      g.arc(h.x, h.y, rr, 0, 6.283);
      g.stroke();
      g.restore();
      return true;
    });
    /* нарисованные линии: держатся 1,5 с после отпускания и тают */
    const line = (L, a) => {
      if (L.pts.length < 2) return;
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = ac;
      g.lineWidth = 5;
      g.lineCap = g.lineJoin = 'round';
      g.shadowColor = ac;
      g.shadowBlur = 16;
      g.beginPath();
      g.moveTo(L.pts[0][0], L.pts[0][1]);
      for (const q of L.pts) g.lineTo(q[0], q[1]);
      g.stroke();
      g.restore();
    };
    DM.lines = DM.lines.filter(L => {
      const p = (now - L.t - 1500) / 700;
      if (p >= 1) return false;
      line(L, p < 0 ? 1 : 1 - p);
      return true;
    });
    if (DM.cur) line(DM.cur, 1);
    /* свечение вокруг курсора */
    if (DM.x > -500) {
      g.save();
      g.fillStyle = ac;
      g.globalAlpha = 0.18;
      g.beginPath();
      g.arc(DM.x, DM.y, 26, 0, 6.283);
      g.fill();
      g.globalAlpha = 0.85;
      g.strokeStyle = ac;
      g.lineWidth = 2.5;
      g.shadowColor = ac;
      g.shadowBlur = 12;
      g.beginPath();
      g.arc(DM.x, DM.y, 26, 0, 6.283);
      g.stroke();
      g.restore();
    }
    kick();
  }
  window.dmSet = function (on) {
    DM.on = !!on;
    try {
      on ? localStorage.setItem('vx-demo', '1') : localStorage.removeItem('vx-demo');
    } catch (e) {}
    $('dmb').hidden = !DM.on;
    DM.lines = [];
    DM.hits = [];
    DM.cur = null;
    DM.spotOn = false;
    const b = $('dmtog');
    if (b) {
      b.classList.toggle('on', DM.on);
      b.textContent = tr(DM.on ? 'Turn off' : 'Turn on');
    }
    kick();
  };
  const typing = t =>
    t &&
    t.closest &&
    t.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable]');
  addEventListener(
    'pointermove',
    e => {
      if (!DM.on) return;
      DM.x = e.clientX;
      DM.y = e.clientY;
      if (DM.cur) {
        DM.cur.pts.push([e.clientX, e.clientY]);
        if (!(e.buttons & 1)) {
          DM.cur.t = performance.now();
          DM.lines.push(DM.cur);
          DM.cur = null;
        }
      }
    },
    { capture: true, passive: true }
  );
  addEventListener(
    'pointerdown',
    e => {
      if (!DM.on) return;
      DM.x = e.clientX;
      DM.y = e.clientY;
      if (e.shiftKey && e.button === 0 && e.pointerType === 'mouse') {
        DM.cur = { pts: [[e.clientX, e.clientY]], t: 0 };
        DM.eat = true;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const el =
          e.target &&
          e.target.closest &&
          e.target.closest(
            'button,a,input,select,textarea,label,[role=button],[role=tab],.row,.card,.tile,.rcard,.qrow,.pplr,.seg>*'
          ),
        r = el && el.getBoundingClientRect();
      DM.hits.push({
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        r: r && r.width < innerWidth * 0.9 && r.height < innerHeight * 0.6 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
      });
    },
    true
  );
  addEventListener(
    'pointerup',
    e => {
      if (DM.cur) {
        DM.cur.t = performance.now();
        DM.lines.push(DM.cur);
        DM.cur = null;
        e.stopPropagation();
      }
    },
    true
  );
  /* нарисованная линия — не клик */
  addEventListener(
    'click',
    e => {
      if (DM.eat) {
        DM.eat = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
  addEventListener(
    'selectstart',
    e => {
      if (DM.cur) e.preventDefault();
    },
    true
  );
  addEventListener(
    'keydown',
    e => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (e.code === 'KeyD' && !e.shiftKey && !e.repeat) {
        e.preventDefault();
        dmSet(!DM.on);
        toast(tr(DM.on ? 'Presentation mode: on' : 'Presentation mode: off'));
        return;
      }
      if (DM.on && e.code === 'KeyX') {
        e.preventDefault();
        e.stopImmediatePropagation();
        DM.spotOn = true;
        kick();
      }
    },
    true
  );
  addEventListener('keyup', e => {
    if (e.code === 'KeyX') DM.spotOn = false;
  });
  addEventListener('blur', () => {
    DM.spotOn = false;
  });
  /* выключатель в Настройках → Курсор и касания */
  const cf = document.querySelector('.seg[data-k="cur"]'),
    fld = cf && cf.closest('.fld');
  if (fld)
    fld.insertAdjacentHTML(
      'afterend',
      `<div class="fld"><span>${esc(tr('Presentation mode'))}</span><div class="rb"><button class="tg" id="dmtog"></button></div><small class="hint">${esc(tr('For showing the app and recording the screen: the cursor and every press are highlighted. Hold Shift and move the mouse to draw, hold X for a spotlight. The D key turns it on and off.'))}</small></div>`
    );
  if ($('dmtog')) $('dmtog').onclick = () => dmSet(!DM.on);
  if (Array.isArray(KEYS)) KEYS.push(['D', 'Presentation mode']);
  let was = false;
  try {
    was = !!localStorage.getItem('vx-demo');
  } catch (e) {}
  dmSet(was);
}
/* #пробел всегда играет и ставит на паузу: и сразу после нажатия кнопки мышью (раньше кнопка в фокусе забирала пробел себе) */
{
  let sp = false;
  addEventListener(
    'keydown',
    e => {
      if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const t = e.target;
      if (t && t.closest && t.closest('input:not([type=range]),textarea,select,[contenteditable]')) return;
      if (typeof cmOpen !== 'undefined' && cmOpen) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      sp = true;
      if (!e.repeat) $('pp').click();
    },
    true
  );
  addEventListener(
    'keyup',
    e => {
      if (e.code === 'Space' && sp) {
        sp = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
}
/* #одна песня — одно «сейчас играет»: включена в «Для вас», потом сохранена (или наоборот) — отмечена во всех списках */
const auSame = (x, y) => !!x && !!y && x.auid != null && y.auid != null && String(x.auid) === String(y.auid);
rowH = (
  f => (t, cur) =>
    f(t, cur && cur.id !== t.id && auSame(cur, t) ? t : cur)
)(rowH);
/* карточки «Для вас» подсвечиваются и для сохранённой копии */
drawDisc = (f =>
  function () {
    const r = f.apply(this, arguments);
    auCards();
    return r;
  })(drawDisc);
function auCards() {
  const c = queue[idx];
  document.querySelectorAll('#list .rcard[data-rk]').forEach(el => {
    const t = (discL[el.dataset.rk] || [])[+el.dataset.ri];
    if (t && c && t.id !== c.id && auSame(t, c)) el.classList.add('on');
  });
}
/* как только играющая песня сохранена, списки и кнопка знают об этом сразу */
saveRemote = (f =>
  async function (t, fav) {
    const id = await f.apply(this, arguments);
    const c = queue[idx];
    if (id != null && c && auSame(c, t)) {
      $('savb').hidden = true;
      draw();
    }
    return id;
  })(saveRemote);

/* #перенос песен: остальные плавно едут на новые места, а не прыгают */
const FL = { still: matchMedia('(prefers-reduced-motion: reduce)') };
function flSnap(els, key) {
  const m = new Map();
  els.forEach(el => {
    const k = key(el);
    if (k != null && !m.has(k)) m.set(k, el.getBoundingClientRect().top);
  });
  return m;
}
function flPlay(els, key, old, lift) {
  /* список не появляется заново, будто новый: песни остаются и только двигаются */
  els.forEach(el => {
    if (old.has(key(el))) el.style.animation = 'none';
  });
  if (FL.still.matches) return;
  const moves = [];
  els.forEach(el => {
    const k = key(el),
      y = old.get(k);
    if (y == null) return;
    const dy = y - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return;
    moves.push(el);
    el.style.transition = 'none';
    el.style.transform = `translateY(${dy}px)`;
    if (k === lift) el.classList.add('flmv');
  });
  if (!moves.length) return;
  moves[0].offsetWidth;
  moves.forEach(el => {
    el.style.transition = 'transform .32s cubic-bezier(.2,.8,.25,1)';
    el.style.transform = '';
    const done = () => {
      el.style.transition = '';
      el.classList.remove('flmv');
      el.removeEventListener('transitionend', done);
    };
    el.addEventListener('transitionend', done);
    setTimeout(done, 420);
  });
}
/* библиотека и альбомы */
{
  const rows = () => [...document.querySelectorAll('#list .row[data-id]')],
    key = el => el.dataset.id;
  ordDrop = (f =>
    async function (id, tid, after) {
      const old = flSnap(rows(), key);
      /* на телефоне поднятая песня начинает с места, где её отпустил палец */
      if (FL.from && FL.from.id === id) {
        old.set(String(id), FL.from.y);
      }
      FL.from = null;
      const r = await f.apply(this, arguments);
      flPlay(rows(), key, old, String(id));
      return r;
    })(ordDrop);
}
/* очередь: песни различаются местом среди одинаковых */
{
  const rows = () => [...document.querySelectorAll('#qpl [data-u]')],
    key = el => {
      const u = +el.dataset.u,
        id = uq[u];
      let n = 0;
      for (let i = 0; i < u; i++) if (uq[i] === id) n++;
      return id + '#' + n;
    };
  qMove = (f =>
    function (i, j) {
      const old = flSnap(rows(), key),
        r = f.apply(this, arguments);
      flPlay(rows(), key, old, null);
      return r;
    })(qMove);
}
/* телефон запоминает, где отпустили поднятую песню */
document.addEventListener(
  'touchend',
  () => {
    if (RT.row && RT.on) {
      FL.from = { id: +RT.row.dataset.id, y: RT.row.getBoundingClientRect().top };
    }
  },
  true
);
document.addEventListener(
  'touchcancel',
  () => {
    if (RT.row && RT.on) {
      FL.from = { id: +RT.row.dataset.id, y: RT.row.getBoundingClientRect().top };
    }
  },
  true
);

/* #перетаскивание к верху или низу длинного списка плавно крутит его, у края быстрее */
{
  const S = { y: -1, x: 0, raf: 0, mode: '' };
  const edge = () => {
    const L = $('list');
    if (!L) return 0;
    const b = L.getBoundingClientRect(),
      z = Math.min(90, b.height / 4);
    if (S.y < b.top + z) return -Math.ceil(18 * Math.min(1, (b.top + z - S.y) / z));
    if (S.y > b.bottom - z) return Math.ceil(18 * Math.min(1, (S.y - (b.bottom - z)) / z));
    return 0;
  };
  const tick = () => {
    S.raf = 0;
    const on = S.mode === 'mouse' ? !!rdId : S.mode === 'touch' ? !!(RT.row && RT.on) : false;
    if (!on) {
      S.mode = '';
      return;
    }
    const v = edge(),
      L = $('list');
    if (v && L) {
      const was = L.scrollTop;
      L.scrollTop += v;
      /* палец стоит, а список едет: снова ищем песню под ним */
      if (S.mode === 'touch' && L.scrollTop !== was) {
        RT.row.style.pointerEvents = 'none';
        const u = rdRow(document.elementFromPoint(S.x, S.y));
        RT.row.style.pointerEvents = '';
        RT.over = u && u !== RT.row ? u : null;
        RT.after = RT.over ? rdAfter(RT.over, S.y) : false;
        rdMark(RT.over, RT.after);
      }
    }
    S.raf = requestAnimationFrame(tick);
  };
  const go = m => {
    S.mode = m;
    if (!S.raf) S.raf = requestAnimationFrame(tick);
  };
  document.addEventListener(
    'dragover',
    e => {
      if (!rdId) return;
      S.y = e.clientY;
      S.x = e.clientX;
      go('mouse');
    },
    true
  );
  document.addEventListener(
    'touchmove',
    e => {
      if (!RT.row || !RT.on || !e.touches[0]) return;
      S.y = e.touches[0].clientY;
      S.x = e.touches[0].clientX;
      go('touch');
    },
    { capture: true, passive: true }
  );
}
/* #режим показа может быть беззвучным: с «Блокировать звук» всё приложение молчит (музыка, радио, кнопки, ритмы, звонки, щелчки), громкость не меняется. Музыка идёт без звука; выключили режим — звук вернулся */
const DMS = { lock: false, muted: new Set(), gates: new Set() };
try {
  DMS.lock = localStorage.getItem('vx-demo-mute') === '1';
} catch (e) {}
const dmsOn = () => DMS.lock && DM.on;
/* любой звук Web Audio на выходе проходит через один выключатель (запись в файл не трогаем) */
{
  const B = window.BaseAudioContext || window.AudioContext,
    d = B && Object.getOwnPropertyDescriptor(B.prototype, 'destination'),
    Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (d && d.get)
    Object.defineProperty(B.prototype, 'destination', {
      configurable: true,
      get() {
        const real = d.get.call(this);
        if (Off && this instanceof Off) return real;
        if (!this.__vxg) {
          const g = this.createGain();
          g.gain.value = dmsOn() ? 0 : 1;
          g.connect(real);
          /* код, который спрашивает число каналов выхода, получает настоящий ответ */
          try {
            Object.defineProperty(g, 'maxChannelCount', { get: () => real.maxChannelCount });
          } catch (e) {}
          this.__vxg = g;
          DMS.gates.add(g);
        }
        return this.__vxg;
      }
    });
}
/* каждый элемент звука и видео: начавшееся во время показа начинается без звука */
/* и остаётся без звука, даже если клавиша прибавит громкость */
function dmsGuard(x) {
  if (x.__vxv) return;
  x.__vxv = 1;
  x.addEventListener('volumechange', () => {
    if (dmsOn() && !x.muted) {
      x.muted = true;
      DMS.muted.add(x);
    }
  });
}
{
  const P = HTMLMediaElement.prototype,
    play = P.play;
  P.play = function () {
    dmsGuard(this);
    if (dmsOn() && !this.muted) {
      this.muted = true;
      DMS.muted.add(this);
    }
    return play.apply(this, arguments);
  };
}
function dmsApply() {
  const on = dmsOn();
  DMS.gates.forEach(g => {
    try {
      g.gain.value = on ? 0 : 1;
    } catch (e) {}
  });
  const els = new Set([...document.querySelectorAll('audio,video')]);
  [
    typeof a !== 'undefined' && a,
    typeof ra !== 'undefined' && ra,
    typeof xa !== 'undefined' && xa,
    typeof customAu !== 'undefined' && customAu
  ].forEach(x => {
    if (x) els.add(x);
  });
  els.forEach(dmsGuard);
  if (on) {
    els.forEach(x => {
      if (!x.muted) {
        x.muted = true;
        DMS.muted.add(x);
      }
    });
  } else {
    DMS.muted.forEach(x => {
      try {
        x.muted = false;
      } catch (e) {}
    });
    DMS.muted.clear();
  }
  ['mute', 'vl'].forEach(k => {
    const b = $(k);
    if (b) b.disabled = on;
  });
  if (typeof volIcon === 'function')
    try {
      volIcon();
    } catch (e) {}
  const t = $('dmb');
  if (t) {
    let i = t.querySelector('.dmsnd');
    if (on && !i) {
      t.querySelector('b').insertAdjacentHTML('afterend', `<i class="dmsnd">${esc(tr('No sound'))}</i>`);
    } else if (!on && i) i.remove();
  }
  const b = $('dmstog');
  if (b) {
    b.classList.toggle('on', DMS.lock);
    b.textContent = tr(DMS.lock ? 'Turn off' : 'Turn on');
  }
}
dmSet = (f =>
  function (on) {
    const r = f.apply(this, arguments);
    dmsApply();
    return r;
  })(dmSet);
/* нажатие на заблокированную громкость объясняет, почему ничего не происходит */
addEventListener(
  'pointerdown',
  e => {
    if (dmsOn() && e.target.closest && e.target.closest('#mute,#vl,#vol')) toast(tr('Sound is blocked in presentation mode'));
  },
  true
);
/* выключатель сразу под «Режимом показа» в Настройках → Курсор и касания */
{
  const f = $('dmtog') && $('dmtog').closest('.fld');
  if (f)
    f.insertAdjacentHTML(
      'afterend',
      `<div class="fld"><span>${esc(tr('Block sound'))}</span><div class="rb"><button class="tg" id="dmstog"></button></div><small class="hint">${esc(tr('While presentation mode is on, the app stays silent and the volume can’t be changed. The music keeps going without sound.'))}</small></div>`
    );
  if ($('dmstog'))
    $('dmstog').onclick = () => {
      DMS.lock = !DMS.lock;
      try {
        DMS.lock ? localStorage.setItem('vx-demo-mute', '1') : localStorage.removeItem('vx-demo-mute');
      } catch (e) {}
      dmsApply();
    };
}
dmsApply();
