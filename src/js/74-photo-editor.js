/* ================= #Фоторедактор «Рисовать вместе»: слои, кисти, выделение, ретушь, цвет, фильтры =================
   Всё, что делает один, сразу видят остальные в голосовом канале. По связи идут три вида сообщений:
   es — кусочек мазка кистью (рисуется у всех сразу), em — список слоёв и размер холста, ep — готовый прямоугольник картинки на слое.
   Любое действие, кроме мазка, заканчивается куском ep, поэтому отдельного сообщения на каждый инструмент не нужно */
const ED = {
  w: 1280, // размер холста
  h: 720,
  L: [], // слои снизу вверх: { id, n имя, v виден, o прозрачность, b наложение, cl обрезан по нижнему, fx стиль, c холст, rv номер изменения }
  cur: '', // выбранный слой
  tool: 'brush',
  sel: null, // выделение: холст-маска или null
  sb: null, // его границы
  clip: null, // скопированное внутри редактора
  T: null, // трансформация, которая сейчас на экране
  st: null, // мазок, который рисуется
  bufs: new Map(), // незаконченные мазки, свои и чужие
  pv: null, // предпросмотр фильтра
  undo: [],
  redo: [],
  rv: 1,
  view: { z: 1, x: 0, y: 0 },
  grid: false,
  src: null, // откуда копирует штамп
  q: Promise.resolve(), // очередь входящих
  o: {
    col: '#ff4fd8',
    col2: '#3df0ff',
    size: 14,
    op: 100,
    hard: 100,
    smooth: 30,
    sym: '',
    kind: 'neon',
    tol: 32,
    shape: 'rect',
    fill: false,
    grad: 'lin',
    ret: 'dodge',
    font: 'Arial',
    ts: 72,
    b: true,
    i: false
  }
};
const EDMAX = 2560, // сторона холста
  EDLAY = 40, // слоёв
  EDCH = 12000, // байт в одном куске
  EDMEM = 60e6; // точек в памяти отмены
const edMk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  },
  edG = c => c.getContext('2d'),
  edCopy = c => {
    const r = edMk(c.width, c.height);
    edG(r).drawImage(c, 0, 0);
    return r;
  },
  edUid = () => Math.random().toString(36).slice(2, 9),
  edL = id => ED.L.find(l => l.id === (id || ED.cur)),
  edClamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  edOn = () => VG.k === 'dr' && !!$('vted') && !$('svst').hidden && !$('svd').hidden;
const EDBM = {
  'source-over': ['Normal blend', 'norm'],
  multiply: ['Multiply', 'mul '],
  screen: ['Screen blend', 'scrn'],
  overlay: ['Overlay', 'over'],
  darken: ['Darken', 'dark'],
  lighten: ['Lighten', 'lite'],
  'color-dodge': ['Color dodge', 'div '],
  'color-burn': ['Color burn', 'idiv'],
  'hard-light': ['Hard light', 'hLit'],
  'soft-light': ['Soft light', 'sLit'],
  difference: ['Difference', 'diff'],
  hue: ['Hue', 'hue '],
  saturation: ['Saturation', 'sat '],
  color: ['Color', 'colr'],
  luminosity: ['Luminosity', 'lum ']
};
Object.assign(IC, {
  e_era: '<path d="M8 20l-5-5L14 4l6 6-10 10z"/><path d="M8 20h12M9 9l6 6"/>',
  e_fill: '<path d="M4 12l8-8 8 8-8 8z"/><path d="M4 12h16M12 4V2"/><path d="M21 16c1 2 1 4 0 4s-1-2 0-4z"/>',
  e_grad: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M12 7v2M12 12v2M12 17v1M16 9v1M16 14v1"/>',
  e_shape: '<rect x="3" y="3" width="11" height="11" rx="1"/><circle cx="15" cy="15" r="6"/>',
  e_text: '<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
  e_move: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
  e_rect: '<rect x="3" y="4" width="18" height="16" stroke-dasharray="3 3"/>',
  e_oval: '<ellipse cx="12" cy="12" rx="9" ry="7.5" stroke-dasharray="3 3"/>',
  e_lasso: '<path d="M7 16c-6-2-5-12 5-12s12 10 3 12c-4 1-8-1-8 1s2 4 0 5"/>',
  e_wand: '<path d="M4 20L14 10M16 3v4M14 5h4M20 9v3M18.500 10.500h3M9 4v2M8 5h2"/>',
  e_pick: '<path d="M14 6l4 4M12 8l4 4-8 8H4v-4zM15 5l2-2 4 4-2 2z"/>',
  e_stamp: '<path d="M9 13V9a3 3 0 1 1 6 0v4M5 17c0-3 2-4 4-4h6c2 0 4 1 4 4zM5 21h14"/>',
  e_heal: '<rect x="1.500" y="8" width="21" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M12 10v4M10 12h4"/>',
  e_smud: '<path d="M10 14V5a2 2 0 0 1 4 0v7l4 1c2 .5 2 2 1.500 4L18 21h-7l-5-6c1-2 3-2 4-1z"/>',
  e_liq: '<path d="M3 8c4-5 6 5 10 0s6 0 8 0M3 16c4-5 6 5 10 0s6 0 8 0"/>',
  e_ret: '<circle cx="12" cy="12" r="5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1"/>',
  e_hand: '<path d="M7 12V6a1.500 1.500 0 0 1 3 0v5V4a1.500 1.500 0 0 1 3 0v7V5a1.500 1.500 0 0 1 3 0v7V8a1.500 1.500 0 0 1 3 0v7c0 4-2 7-6 7-3 0-5-1-7-5l-2-4c0-2 2-2 3-1z"/>',
  e_lay: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>'
});
/* инструменты: ключ, значок, название, клавиша */
const EDT = [
  ['move', 'e_move', 'Transform', 'V'],
  ['rsel', 'e_rect', 'Rectangle selection', 'M'],
  ['osel', 'e_oval', 'Oval selection', 'O'],
  ['lasso', 'e_lasso', 'Lasso', 'L'],
  ['wand', 'e_wand', 'Magic wand', 'W'],
  ['brush', 'brush', 'Brush', 'B'],
  ['erase', 'e_era', 'Eraser', 'E'],
  ['fill', 'e_fill', 'Fill', 'K'],
  ['grad', 'e_grad', 'Gradient', 'G'],
  ['shape', 'e_shape', 'Shapes', 'U'],
  ['text', 'e_text', 'Text', 'T'],
  ['pick', 'e_pick', 'Eyedropper', 'I'],
  ['clone', 'e_stamp', 'Clone stamp', 'S'],
  ['heal', 'e_heal', 'Healing brush', 'J'],
  ['ret', 'e_ret', 'Retouch', 'R'],
  ['smudge', 'e_smud', 'Smudge', 'N'],
  ['liq', 'e_liq', 'Liquify', 'P'],
  ['hand', 'e_hand', 'Move the canvas', 'H']
];

/* #холст и слои */
const edNew = (id, n, w, h) => ({ id, n, v: 1, o: 1, b: 'source-over', cl: 0, fx: null, c: edMk(w || ED.w, h || ED.h), rv: ++ED.rv });
/* чистый холст. Имена первых слоёв у всех одинаковые, поэтому мазки совпадут, даже если список ещё в пути */
function edReset(w, h) {
  Object.assign(ED, { w: w || 1280, h: h || 720, sel: null, sb: null, T: null, st: null, pv: null, src: null, undo: [], redo: [] });
  ED.bufs.clear();
  const bg = edNew('bg', tr('Background')),
    g = edG(bg.c);
  g.fillStyle = '#0b0420';
  g.fillRect(0, 0, ED.w, ED.h);
  ED.L = [bg, edNew('l1', tr('Layer') + ' 1')];
  ED.cur = 'l1';
  ED.view = { z: 1, x: 0, y: 0 };
}
/* слой изменился */
function edBump(l) {
  l.rv = ++ED.rv;
  edPaint();
  edThumbs();
}
/* собрать все видимые слои в одну картинку */
let edS1 = null,
  edS2 = null;
const edScr = (c, w, h) => {
  if (!c || c.width !== w || c.height !== h) return edMk(w, h);
  const g = edG(c);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  return c;
};
/* картинка слоя вместе с тем, что рисуется прямо сейчас */
function edLive(l, i) {
  const base = ED.pv && ED.pv.l === l.id ? ED.pv.c : l.c,
    B = [...ED.bufs.values()].filter(b => b.l === l.id),
    T = ED.T && ED.T.l === l.id ? ED.T : null,
    low = l.cl && i > 0 ? ED.L[i - 1] : null;
  if (!B.length && !T && !low) return base;
  edS1 = edScr(edS1, ED.w, ED.h);
  const g = edG(edS1);
  g.drawImage(base, 0, 0);
  for (const b of B) edBake(g, b);
  if (T) edTDraw(g, T);
  if (low) {
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(low.c, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }
  return edS1;
}
function edCompose(g) {
  g.clearRect(0, 0, ED.w, ED.h);
  ED.L.forEach((l, i) => {
    if (!l.v) return;
    const c = edLive(l, i),
      f = l.fx;
    g.save();
    g.globalAlpha = l.o;
    g.globalCompositeOperation = l.b;
    if (f && f.o) {
      const s = edSil(l, c, f.c);
      for (let k = 0; k < 24; k++) g.drawImage(s, Math.cos(k * 0.2618) * f.o, Math.sin(k * 0.2618) * f.o);
    }
    if (f && f.g) {
      g.shadowColor = f.c;
      g.shadowBlur = f.g;
      g.drawImage(c, 0, 0);
    }
    if (f && f.s) {
      g.shadowColor = 'rgba(0,0,0,.8)';
      g.shadowBlur = f.s;
      g.shadowOffsetX = g.shadowOffsetY = f.s / 3;
    }
    g.drawImage(c, 0, 0);
    g.restore();
  });
}
/* силуэт слоя одним цветом: из него складывается обводка */
function edSil(l, c, col) {
  if (l._s && l._s.k === l.rv + col && c === l.c) return l._s.c;
  const s = edCopy(c),
    g = edG(s);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = col;
  g.fillRect(0, 0, ED.w, ED.h);
  if (c === l.c) l._s = { k: l.rv + col, c: s };
  return s;
}
const edFlat = () => {
  const c = edMk(ED.w, ED.h);
  edCompose(edG(c));
  return c;
};
let edRaf = 0;
function edPaint() {
  if (edRaf || !$('vtcv')) return;
  edRaf = requestAnimationFrame(() => {
    edRaf = 0;
    const c = $('vtcv');
    if (!c) return;
    if (c.width !== ED.w || c.height !== ED.h) {
      for (const x of [c, $('vtov')]) {
        x.width = ED.w;
        x.height = ED.h;
      }
      edView();
    }
    edCompose(edG(c));
    edOver();
  });
}
/* отличия двух картинок: прямоугольник, внутри которого что-то поменялось */
function edDiff(a, b, box) {
  const x = Math.floor(edClamp(box ? box.x : 0, 0, ED.w)),
    y = Math.floor(edClamp(box ? box.y : 0, 0, ED.h)),
    w = Math.ceil(edClamp(box ? box.x + box.w : ED.w, 0, ED.w)) - x,
    h = Math.ceil(edClamp(box ? box.y + box.h : ED.h, 0, ED.h)) - y;
  if (w < 1 || h < 1) return null;
  const A = new Uint32Array(edG(a).getImageData(x, y, w, h).data.buffer),
    B = new Uint32Array(edG(b).getImageData(x, y, w, h).data.buffer);
  let x0 = w,
    x1 = -1,
    y0 = h,
    y1 = -1;
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i++)
      if (A[i] !== B[i]) {
        if (k < x0) x0 = k;
        if (k > x1) x1 = k;
        if (j < y0) y0 = j;
        y1 = j;
      }
  return x1 < 0 ? null : { x: x + x0, y: y + y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const edPart = (c, b) => {
  const r = edMk(b.w, b.h);
  edG(r).drawImage(c, -b.x, -b.y);
  return r;
};
const edPut = (l, c, x, y) => {
  const g = edG(l.c);
  g.clearRect(x, y, c.width, c.height);
  g.drawImage(c, x, y);
};

/* #отмена */
function edPush(e) {
  e.n = e.b.c ? e.b.c.width * e.b.c.height * 2 : 0;
  ED.undo.push(e);
  ED.redo = [];
  let n = 0;
  for (let i = ED.undo.length - 1; i >= 0; i--) {
    n += ED.undo[i].n || ED.w * ED.h * 2;
    if (n > EDMEM && i < ED.undo.length - 3) {
      ED.undo.splice(0, i + 1);
      break;
    }
  }
}
/* закончить изменение слоя: учесть выделение, запомнить для отмены, отправить остальным. before — слой до изменения */
function edCommit(l, before, k) {
  k = k || {};
  if (ED.sel && !k.all) {
    const n = edCopy(l.c),
      g = edG(n),
      m = edG(l.c);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(ED.sel, 0, 0);
    m.clearRect(0, 0, ED.w, ED.h);
    m.drawImage(before, 0, 0);
    m.globalCompositeOperation = 'destination-out';
    m.drawImage(ED.sel, 0, 0);
    m.globalCompositeOperation = 'lighter';
    m.drawImage(n, 0, 0);
    m.globalCompositeOperation = 'source-over';
  }
  const box = edDiff(before, l.c, k.box);
  if (box) {
    edPush({ l: l.id, b: { c: edPart(before, box), x: box.x, y: box.y }, a: { c: edPart(l.c, box), x: box.x, y: box.y } });
    if (!k.sent) edPatch(l, box);
  }
  edBump(l);
  edBtns();
}
/* изменить выбранный слой функцией fn(контекст, слой) */
function edDo(fn, k) {
  edTEnd();
  const l = edL();
  if (!l) return;
  if (!l.v) {
    toast(tr('This layer is hidden'));
    return;
  }
  const b = edCopy(l.c);
  fn(edG(l.c), l);
  edCommit(l, b, k);
}
/* снимок всего документа. Слои, которые не менялись, не копируются второй раз */
function edSnap() {
  return {
    w: ED.w,
    h: ED.h,
    cur: ED.cur,
    L: ED.L.map(l => {
      if (!l._c || l._c.rv !== l.rv) l._c = { rv: l.rv, c: edCopy(l.c) };
      return { ...edMetaOf(l), c: l._c.c, rv: l.rv };
    })
  };
}
/* изменить строение документа: слои, порядок, размер */
function edStruct(fn) {
  edTEnd();
  const b = edSnap();
  fn();
  const a = edSnap();
  edPush({ b, a });
  edSync(b);
}
/* отправить разницу: список слоёв и картинки тех, что изменились */
function edSync(old) {
  edMeta(old.L.map(l => l.id).filter(id => !edL(id)));
  for (const l of ED.L) {
    const o = old.L.find(x => x.id === l.id);
    if (!o || o.rv !== l.rv || old.w !== ED.w || old.h !== ED.h) edPatch(l);
  }
  edPaint();
  edList();
  edBtns();
}
function edRestore(s) {
  const old = edSnap();
  ED.w = s.w;
  ED.h = s.h;
  ED.L = s.L.map(x => {
    const l = { ...x, c: edCopy(x.c) };
    return l;
  });
  ED.cur = edL(s.cur) ? s.cur : (ED.L[ED.L.length - 1] || {}).id;
  if (old.w !== ED.w || old.h !== ED.h) edSel(null);
  edSync(old);
}
function edUndo(back) {
  if (ED.T) {
    edTEnd(true);
    return;
  }
  const e = (back ? ED.redo : ED.undo).pop();
  if (!e) return;
  (back ? ED.undo : ED.redo).push(e);
  const x = back ? e.a : e.b;
  if (e.l) {
    const l = edL(e.l);
    if (l) {
      edPut(l, x.c, x.x, x.y);
      edPatch(l, { x: x.x, y: x.y, w: x.c.width, h: x.c.height });
      edBump(l);
    }
  } else edRestore(x);
  edBtns();
}

/* #связь: своё уходит каждому по очереди, чужое тоже применяется по очереди */
const edPeers = () => [...SVV.pcs.values()].filter(p => p.dc && p.dc.readyState === 'open');
function edOut(m, one) {
  for (const p of one ? [one] : edPeers())
    p.edq = (p.edq || Promise.resolve())
      .then(async () => {
        const M = await m;
        for (const x of Array.isArray(M) ? M : [M]) {
          let w = 0;
          while (p.dc.readyState === 'open' && p.dc.bufferedAmount > 400000 && w++ < 600) await new Promise(r => setTimeout(r, 25));
          rpSend(p, { t: 'vt', ...x });
        }
      })
      .catch(() => {});
}
const edMetaOf = l => ({ id: l.id, n: l.n, v: l.v, o: l.o, b: l.b, cl: l.cl, fx: l.fx });
function edMeta(del, one) {
  edOut({ k: 'em', w: ED.w, h: ED.h, L: ED.L.map(edMetaOf), del: del || [] }, one);
}
/* отправить прямоугольник слоя картинкой */
function edPatch(l, box, one) {
  if (!edPeers().length) return;
  const b = box || { x: 0, y: 0, w: l.c.width, h: l.c.height },
    c = edPart(l.c, b),
    id = edUid();
  edOut(
    new Promise(ok => c.toBlob(ok, b.w * b.h > 90000 ? 'image/webp' : 'image/png', 0.95)).then(async f => {
      const u = new Uint8Array(await f.arrayBuffer()),
        n = Math.ceil(u.length / EDCH);
      return Array.from({ length: n }, (_, i) => ({
        k: 'ep',
        l: l.id,
        id,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        i,
        n,
        d: btoa(String.fromCharCode(...u.subarray(i * EDCH, (i + 1) * EDCH)))
      }));
    }),
    one
  );
}
/* новому человеку: весь документ */
function edAll(p) {
  edMeta([], p);
  ED.L.forEach(l => edPatch(l, null, p));
}
function edMsg(p, m) {
  ED.q = ED.q.then(() => edIn(p, m)).catch(() => {});
}
const edCol = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#ffffff');
async function edIn(p, m) {
  if (VG.k !== 'dr') return;
  if (m.k === 'em') edInMeta(m);
  else if (m.k === 'es') edInStroke(p, m);
  else if (m.k === 'ep') {
    const n = +m.n,
      i = +m.i,
      key = String(m.id || '').slice(0, 12);
    if (!(n > 0 && n <= 1200 && i >= 0 && i < n) || typeof m.d !== 'string' || m.d.length > EDCH * 1.4) return;
    const R = (p.edp = p.edp && p.edp.id === key ? p.edp : { id: key, L: [], got: 0 });
    if (R.L[i]) return;
    R.L[i] = Uint8Array.from(atob(m.d), c => c.charCodeAt(0));
    if (++R.got < n) return;
    p.edp = null;
    const l = edL(String(m.l)),
      B = await createImageBitmap(new Blob(R.L));
    if (!l || B.width > EDMAX || B.height > EDMAX) return;
    edPut(l, B, Math.round(+m.x) || 0, Math.round(+m.y) || 0);
    edBump(l);
  }
}
/* пришёл список слоёв. Свои новые слои, о которых там не знали, остаются */
function edInMeta(m) {
  const w = Math.round(edClamp(+m.w || 0, 16, EDMAX)),
    h = Math.round(edClamp(+m.h || 0, 16, EDMAX)),
    size = w !== ED.w || h !== ED.h,
    del = new Set((Array.isArray(m.del) ? m.del : []).map(String));
  if (!Array.isArray(m.L)) return;
  if (size) {
    edTEnd(true);
    ED.w = w;
    ED.h = h;
    edSel(null);
    for (const l of ED.L) {
      const c = edMk(w, h);
      edG(c).drawImage(l.c, 0, 0);
      l.c = c;
    }
  }
  if (ED.T && del.has(ED.T.l)) ED.T = null;
  const N = m.L.slice(0, EDLAY).map(x => {
    const id = String(x.id).slice(0, 12),
      l = edL(id) || edNew(id, '');
    const f = x.fx && typeof x.fx === 'object' ? x.fx : null;
    return Object.assign(l, {
      n: String(x.n || '').slice(0, 40),
      v: x.v ? 1 : 0,
      o: edClamp(+x.o || 0, 0, 1),
      b: EDBM[x.b] ? x.b : 'source-over',
      cl: x.cl ? 1 : 0,
      fx: f && { s: edClamp(+f.s || 0, 0, 100), g: edClamp(+f.g || 0, 0, 100), o: edClamp(+f.o || 0, 0, 40), c: edCol(f.c) }
    });
  });
  const own = ED.L.filter(l => !N.includes(l) && !del.has(l.id));
  ED.L = [...N, ...own].slice(0, EDLAY);
  if (!edL()) ED.cur = (ED.L[ED.L.length - 1] || {}).id;
  edPaint();
  edList();
}

/* #кисть */
/* во сколько мест попадает каждый мазок: зеркало или узор по кругу */
function edSym(o) {
  const X = ED.w,
    Y = ED.h;
  if (o.sym === 'x')
    return [
      [1, 0, 0, 1, 0, 0],
      [-1, 0, 0, 1, X, 0]
    ];
  if (o.sym === 'm') {
    const R = [];
    for (let i = 0; i < 6; i++)
      for (const s of [1, -1]) {
        const a = (i * Math.PI) / 3,
          c = Math.cos(a),
          n = Math.sin(a);
        R.push([c * s, n * s, -n, c, X / 2 - (c * s * X) / 2 + (n * Y) / 2, Y / 2 - (n * s * X) / 2 - (c * Y) / 2]);
      }
    return R;
  }
  return [[1, 0, 0, 1, 0, 0]];
}
const EDST = new Map();
/* мягкая точка кисти */
function edStamp(o) {
  const k = o.c + '|' + o.h;
  if (!EDST.has(k)) {
    const c = edMk(128, 128),
      g = edG(c),
      r = g.createRadialGradient(64, 64, 64 * Math.min(0.98, o.h / 100), 64, 64, 64);
    r.addColorStop(0, o.c);
    r.addColorStop(1, o.c + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    if (EDST.size > 30) EDST.clear();
    EDST.set(k, c);
  }
  return EDST.get(k);
}
/* нарисовать кусочек мазка. P — тройки: x, y, нажим */
function edSeg(g, o, P) {
  for (const M of edSym(o)) {
    g.save();
    g.setTransform(...M);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = o.c;
    if (o.kind === 'neon') {
      g.shadowColor = o.c;
      g.shadowBlur = o.w * 2;
    }
    for (let i = P.length > 3 ? 3 : 0; i < P.length; i += 3) {
      const x = P[i],
        y = P[i + 1],
        w = Math.max(0.5, o.w * P[i + 2]),
        px = i ? P[i - 3] : x,
        py = i ? P[i - 2] : y;
      if (o.kind === 'spray') {
        let s = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758) % 1;
        const rn = () => (s = (s * 9301.37 + 0.2113) % 1);
        for (let k = 0; k < 6 + w / 3; k++) {
          const a = rn() * 6.283,
            r = Math.sqrt(rn()) * w;
          g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.5, 1.5);
        }
      } else if (o.kind === 'neon' || o.h >= 97) {
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(x + (px === x && py === y ? 0.01 : 0), y);
        g.stroke();
      } else {
        const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / Math.max(1, w * 0.1))),
          S = edStamp(o);
        for (let k = 1; k <= n; k++) g.drawImage(S, px + ((x - px) * k) / n - w / 2, py + ((y - py) * k) / n - w / 2, w, w);
      }
    }
    g.restore();
  }
}
/* положить мазок на слой */
function edBake(g, b) {
  let c = b.c;
  if (b.me && ED.sel) {
    edS2 = edScr(edS2, ED.w, ED.h);
    const q = edG(edS2);
    q.drawImage(c, 0, 0);
    q.globalCompositeOperation = 'destination-in';
    q.drawImage(ED.sel, 0, 0);
    q.globalCompositeOperation = 'source-over';
    c = edS2;
  }
  g.save();
  g.globalAlpha = b.o.o;
  g.globalCompositeOperation = b.o.er ? 'destination-out' : 'source-over';
  g.drawImage(c, 0, 0);
  g.restore();
}
/* чужой мазок */
function edInStroke(p, m) {
  const key = p.id + String(m.id).slice(0, 12),
    l = edL(String(m.l));
  let b = ED.bufs.get(key);
  if (!l) return;
  if (!b) {
    if (ED.bufs.size > 20) return;
    const o = m.o || {};
    b = {
      l: l.id,
      c: edMk(ED.w, ED.h),
      last: [],
      o: {
        c: edCol(o.c),
        w: edClamp(+o.w || 4, 1, 400),
        h: edClamp(+o.h || 0, 0, 100),
        o: edClamp(+o.o || 0, 0, 1),
        er: o.er ? 1 : 0,
        kind: ['neon', 'spray'].includes(o.kind) ? o.kind : 'pen',
        sym: ['x', 'm'].includes(o.sym) ? o.sym : ''
      }
    };
    ED.bufs.set(key, b);
  }
  if (Array.isArray(m.p) && m.p.length <= 900 && m.p.length % 3 === 0 && m.p.length) {
    const P = m.p.map(n => edClamp(+n || 0, -3000, 6000));
    edSeg(edG(b.c), b.o, [...b.last, ...P]);
    b.last = P.slice(-3);
  }
  if (m.end) {
    ED.bufs.delete(key);
    if (!m.no) {
      edBake(edG(l.c), b);
      l.rv = ++ED.rv;
      edThumbs();
    }
  }
  edPaint();
}
/* свой мазок: начало, движение, конец */
function edStroke(pt) {
  const o = ED.o,
    l = edL();
  if (!l) return;
  const id = edUid(),
    er = ED.tool === 'erase';
  ED.st = {
    id,
    l: l.id,
    live: !ED.sel,
    out: [],
    at: 0,
    pos: pt,
    box: null,
    b: {
      me: 1,
      l: l.id,
      c: edMk(ED.w, ED.h),
      last: [],
      o: {
        c: er ? '#000000' : o.col,
        w: o.size,
        h: o.hard,
        o: o.op / 100,
        er: er ? 1 : 0,
        kind: ED.tool === 'brush' ? o.kind : 'pen',
        sym: o.sym
      }
    }
  };
  ED.bufs.set('me', ED.st.b);
  edStrokeTo([pt]);
}
function edStrokeTo(pts, last) {
  const s = ED.st,
    b = s.b,
    k = last ? 1 : 1 - (ED.o.smooth / 100) * 0.88,
    P = [];
  for (const q of pts) {
    s.pos = [s.pos[0] + (q[0] - s.pos[0]) * k, s.pos[1] + (q[1] - s.pos[1]) * k, q[2]];
    P.push(+s.pos[0].toFixed(1), +s.pos[1].toFixed(1), +q[2].toFixed(2));
    const r = b.o.w * 4 + 4,
      B = s.box || { x: s.pos[0], y: s.pos[1], x1: s.pos[0], y1: s.pos[1] };
    s.box = {
      x: Math.min(B.x, s.pos[0] - r),
      y: Math.min(B.y, s.pos[1] - r),
      x1: Math.max(B.x1, s.pos[0] + r),
      y1: Math.max(B.y1, s.pos[1] + r)
    };
  }
  edSeg(edG(b.c), b.o, [...b.last, ...P]);
  b.last = P.slice(-3);
  if (s.live) {
    s.out.push(...P);
    if (last || s.out.length > 600 || Date.now() - s.at > 45) edFlush();
  }
  edPaint();
}
function edFlush(end, no) {
  const s = ED.st;
  if (!s.live || (!s.out.length && !end)) return;
  s.at = Date.now();
  edOut({ k: 'es', id: s.id, l: s.l, o: s.b.o, p: s.out.splice(0), ...(end ? { end: 1 } : {}), ...(no ? { no: 1 } : {}) });
}
function edStrokeEnd(pt, no) {
  const s = ED.st,
    l = edL(s.l);
  if (pt && !no) edStrokeTo([pt], true);
  edFlush(true, no);
  ED.st = null;
  ED.bufs.delete('me');
  if (l && !no) {
    const before = edCopy(l.c);
    edBake(edG(l.c), s.b);
    const x = s.box;
    edCommit(l, before, { all: 1, sent: s.live, box: s.b.o.sym ? null : { x: x.x, y: x.y, w: x.x1 - x.x, h: x.y1 - x.y } });
  } else edPaint();
}

/* #ретушь: кисти, которые меняют то, что уже нарисовано */
function edDab(l, x, y, S) {
  const r = Math.max(2, ED.o.size / 2),
    X = Math.floor(x - r),
    Y = Math.floor(y - r),
    N = Math.ceil(r * 2),
    g = edG(l.c),
    k = ED.tool === 'ret' ? ED.o.ret : ED.tool,
    I = g.getImageData(X, Y, N, N),
    d = I.data,
    f0 = ED.o.op / 100;
  const each = fn => {
    for (let j = 0, i = 0; j < N; j++)
      for (let q = 0; q < N; q++, i += 4) {
        const e = 1 - ((q - r) ** 2 + (j - r) ** 2) / (r * r);
        if (e > 0) fn(i, e * f0, q, j);
      }
  };
  if (k === 'clone') {
    if (!S.off) S.off = [ED.src[0] - x, ED.src[1] - y];
    const s = edG(S.before).getImageData(X + Math.round(S.off[0]), Y + Math.round(S.off[1]), N, N).data;
    each((i, f) => {
      const e = Math.min(1, f * 2);
      for (let c = 0; c < 4; c++) d[i + c] += (s[i + c] - d[i + c]) * e;
    });
  } else if (k === 'dodge') each((i, f) => [0, 1, 2].forEach(c => (d[i + c] += (255 - d[i + c]) * f * 0.12)));
  else if (k === 'burn') each((i, f) => [0, 1, 2].forEach(c => (d[i + c] *= 1 - f * 0.12)));
  else if (k === 'sat' || k === 'desat')
    each((i, f) => {
      const m = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11,
        e = k === 'sat' ? 1 + f * 0.15 : 1 - f * 0.2;
      for (let c = 0; c < 3; c++) d[i + c] = m + (d[i + c] - m) * e;
    });
  else if (k === 'blur' || k === 'sharp') {
    const s = d.slice();
    edBoxBlur(s, N, N, Math.max(1, Math.min(4, r / 12)));
    each((i, f) => {
      for (let c = 0; c < 4; c++) d[i + c] += (k === 'blur' ? s[i + c] - d[i + c] : c < 3 ? (d[i + c] - s[i + c]) * 0.5 : 0) * f;
    });
  } else if (k === 'smudge') {
    const s = S.prev;
    if (s) each((i, f) => [0, 1, 2, 3].forEach(c => (d[i + c] += (s[i + c] - d[i + c]) * f * 0.85)));
    S.prev = d.slice();
  } else if (k === 'liq') {
    const dx = x - S.lx,
      dy = y - S.ly,
      s = d.slice();
    each((i, f, q, j) => {
      const u = edClamp(q - dx * f, 0, N - 1.001),
        v = edClamp(j - dy * f, 0, N - 1.001),
        a = Math.floor(u),
        b = Math.floor(v),
        fu = u - a,
        fv = v - b,
        o = (b * N + a) * 4;
      for (let c = 0; c < 4; c++)
        d[i + c] =
          (s[o + c] * (1 - fu) + s[o + 4 + c] * fu) * (1 - fv) + (s[o + N * 4 + c] * (1 - fu) + s[o + N * 4 + 4 + c] * fu) * fv;
    });
  }
  g.putImageData(I, X, Y);
  S.lx = x;
  S.ly = y;
}
/* убрать пятно или предмет: подходящий кусок рядом переносится на его место, а тон подгоняется по краю */
function edHeal(l, mask) {
  const b = edBounds(mask);
  if (!b) return;
  const X = Math.max(0, b.x - 2),
    Y = Math.max(0, b.y - 2),
    W = Math.min(ED.w, b.x + b.w + 2) - X,
    H = Math.min(ED.h, b.y + b.h + 2) - Y,
    g = edG(l.c),
    D = g.getImageData(0, 0, ED.w, ED.h).data,
    A = edG(mask).getImageData(X, Y, W, H).data,
    M = new Uint8Array(W * H),
    ring = [];
  for (let i = 0; i < M.length; i++) M[i] = A[i * 4 + 3] > 24 ? 1 : 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!M[i] && ((x && M[i - 1]) || (x < W - 1 && M[i + 1]) || (y && M[i - W]) || (y < H - 1 && M[i + W]))) ring.push([x, y]);
    }
  if (!ring.length) return;
  const at = (x, y) => ((Y + y) * ED.w + X + x) * 4,
    st = Math.max(1, Math.floor(ring.length / 250));
  let best = null,
    bs = Infinity;
  for (let t = 0; t < 1200; t++) {
    const R = 1 + (t / 1200) * 4,
      dx = Math.round((Math.random() * 2 - 1) * W * R),
      dy = Math.round((Math.random() * 2 - 1) * H * R);
    if (X + dx < 0 || Y + dy < 0 || X + dx + W > ED.w || Y + dy + H > ED.h) continue;
    if (Math.abs(dx) < W && Math.abs(dy) < H) {
      let hit = false;
      for (let i = 0; i < M.length && !hit; i += 7)
        if (M[i]) {
          const x = (i % W) + dx,
            y = Math.floor(i / W) + dy;
          hit = x >= 0 && y >= 0 && x < W && y < H && !!M[y * W + x];
        }
      if (hit) continue;
    }
    let s = 0;
    for (let i = 0; i < ring.length && s < bs; i += st) {
      const p = at(...ring[i]),
        q = at(ring[i][0] + dx, ring[i][1] + dy);
      for (let c = 0; c < 4; c++) s += (D[p + c] - D[q + c]) ** 2;
    }
    if (s < bs) {
      bs = s;
      best = [dx, dy];
    }
  }
  const [ox, oy] = best || [0, 0],
    I = g.getImageData(X, Y, W, H);
  for (let c = 0; c < 4; c++) {
    /* поправка тона: на краю известна, внутри плавно растекается */
    const E = new Float32Array(W * H);
    let av = 0;
    for (const [x, y] of ring) av += E[y * W + x] = D[at(x, y) + c] - (best ? D[at(x + ox, y + oy) + c] : 0);
    av /= ring.length;
    for (let i = 0; i < M.length; i++) if (M[i]) E[i] = av;
    for (let n = Math.min(260, Math.ceil(2.5e7 / M.length)); n--; )
      for (let y = 1; y < H - 1; y++)
        for (let x = 1, i = y * W + 1; x < W - 1; x++, i++)
          if (M[i]) E[i] += 1.7 * ((E[i - 1] + E[i + 1] + E[i - W] + E[i + W]) / 4 - E[i]);
    for (let i = 0; i < M.length; i++)
      if (M[i]) I.data[i * 4 + c] = E[i] + (best ? D[at((i % W) + ox, Math.floor(i / W) + oy) + c] : 0);
  }
  g.putImageData(I, X, Y);
}

/* #выделение */
/* границы непрозрачного */
function edBounds(c) {
  const w = c.width,
    h = c.height,
    d = edG(c).getImageData(0, 0, w, h).data;
  let x0 = w,
    x1 = -1,
    y0 = h,
    y1 = -1;
  for (let y = 0, i = 3; y < h; y++)
    for (let x = 0; x < w; x++, i += 4)
      if (d[i] > 2) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/* новое выделение. how: '' — вместо старого, '+' — добавить, '-' — вычесть */
function edSel(m, how) {
  if (m && how && ED.sel) {
    const c = edCopy(ED.sel),
      g = edG(c);
    g.globalCompositeOperation = how === '+' ? 'source-over' : 'destination-out';
    g.drawImage(m, 0, 0);
    m = c;
  } else if (how === '-') m = null;
  ED.sb = m && edBounds(m);
  ED.sel = ED.sb ? m : null;
  ED.ants = null;
  edPaint();
}
const edMaskOf = fn => {
  const c = edMk(ED.w, ED.h),
    g = edG(c);
  g.fillStyle = '#000';
  g.beginPath();
  fn(g);
  g.fill();
  return c;
};
/* похожий цвет вокруг точки: маска для палочки и заливки */
function edFlood(c, x, y, tol) {
  const W = ED.w,
    H = ED.h,
    d = edG(c).getImageData(0, 0, W, H).data,
    out = new ImageData(W, H),
    o = new Uint32Array(out.data.buffer);
  x = Math.floor(x);
  y = Math.floor(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const s = (y * W + x) * 4,
    C = [d[s], d[s + 1], d[s + 2], d[s + 3]],
    ok = i => {
      const p = i * 4,
        z = !C[3] && !d[p + 3];
      return (
        !o[i] &&
        (z ||
          Math.max(Math.abs(d[p] - C[0]), Math.abs(d[p + 1] - C[1]), Math.abs(d[p + 2] - C[2]), Math.abs(d[p + 3] - C[3])) <= tol)
      );
    },
    Q = [y * W + x];
  while (Q.length) {
    let i = Q.pop();
    if (!ok(i)) continue;
    const row = Math.floor(i / W) * W;
    while (i > row && ok(i - 1)) i--;
    let up = false,
      dn = false;
    for (; i < row + W && ok(i); i++) {
      o[i] = 0xff000000;
      const u = i >= W && ok(i - W),
        n = i < W * (H - 1) && ok(i + W);
      if (u && !up) Q.push(i - W);
      if (n && !dn) Q.push(i + W);
      up = u;
      dn = n;
    }
  }
  const r = edMk(W, H);
  edG(r).putImageData(out, 0, 0);
  return r;
}
/* сетка, бегущая рамка выделения, рамка трансформации, кружок кисти */
function edOver() {
  const c = $('vtov');
  if (!c) return;
  const g = edG(c),
    z = edZ();
  g.clearRect(0, 0, c.width, c.height);
  if (ED.grid) {
    g.strokeStyle = 'rgba(160,140,255,.35)';
    g.lineWidth = 1 / z;
    g.beginPath();
    for (let x = 80; x < ED.w; x += 80) {
      g.moveTo(x, 0);
      g.lineTo(x, ED.h);
    }
    for (let y = 80; y < ED.h; y += 80) {
      g.moveTo(0, y);
      g.lineTo(ED.w, y);
    }
    g.stroke();
  }
  if (ED.sel) {
    const k = z.toFixed(2);
    if (!ED.ants || ED.ants.k !== k) {
      const a = edMk(ED.w, ED.h),
        q = edG(a),
        r = Math.max(1, 1.3 / z);
      for (const [x, y] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r]
      ])
        q.drawImage(ED.sel, x, y);
      q.globalCompositeOperation = 'destination-out';
      q.drawImage(ED.sel, 0, 0);
      ED.ants = { k, c: a, p: edMk(ED.w, ED.h) };
    }
    const q = edG(ED.ants.p),
      s = Math.max(4, 6 / z),
      t = ((Date.now() / 60) % 8) * (s / 4);
    q.globalCompositeOperation = 'source-over';
    q.fillStyle = '#fff';
    q.fillRect(0, 0, ED.w, ED.h);
    q.strokeStyle = '#a020f0';
    q.lineWidth = s;
    q.beginPath();
    for (let x = -ED.h; x < ED.w + s * 3; x += s * 2.83) {
      q.moveTo(x + t, 0);
      q.lineTo(x + t + ED.h, ED.h);
    }
    q.stroke();
    q.globalCompositeOperation = 'destination-in';
    q.drawImage(ED.ants.c, 0, 0);
    g.drawImage(ED.ants.p, 0, 0);
  }
  const D = ED.drag;
  if (D && D.draw) {
    g.save();
    D.draw(g, z);
    g.restore();
  }
  if (ED.T) edTBox(g, ED.T, z);
  if (ED.hov && /brush|erase|clone|heal|ret|smudge|liq/.test(ED.tool)) {
    g.lineWidth = 1.5 / z;
    for (const [col, r] of [
      ['#000', ED.o.size / 2 + 1 / z],
      ['#fff', ED.o.size / 2]
    ]) {
      g.strokeStyle = col;
      g.beginPath();
      g.arc(ED.hov[0], ED.hov[1], Math.max(1, r), 0, 6.283);
      g.stroke();
    }
    if (ED.tool === 'clone' && ED.src) {
      const [x, y] = ED.src,
        r = 8 / z;
      g.strokeStyle = '#3df0ff';
      g.beginPath();
      g.moveTo(x - r, y);
      g.lineTo(x + r, y);
      g.moveTo(x, y - r);
      g.lineTo(x, y + r);
      g.stroke();
    }
  }
}
setInterval(() => {
  if (ED.sel && edOn() && !document.hidden) edOver();
}, 120);

/* #трансформация: перенос, размер, поворот */
function edTStart(img, box) {
  const l = edL();
  if (!l || !l.v) {
    if (l) toast(tr('This layer is hidden'));
    return;
  }
  const before = edCopy(l.c);
  if (!img) {
    let c = l.c;
    if (ED.sel) {
      c = edCopy(l.c);
      const g = edG(c);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(ED.sel, 0, 0);
    }
    const b = edBounds(c);
    if (!b) return;
    img = edPart(c, b);
    box = b;
    const g = edG(l.c);
    if (ED.sel) {
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(ED.sel, 0, 0);
      g.globalCompositeOperation = 'source-over';
      edSel(null);
    } else g.clearRect(0, 0, ED.w, ED.h);
  }
  ED.T = { l: l.id, img, before, x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w, h: box.h, r: 0 };
  edPaint();
  edBtns();
}
function edTDraw(g, T) {
  g.save();
  g.imageSmoothingQuality = 'high';
  g.translate(T.x, T.y);
  g.rotate(T.r);
  g.scale(Math.sign(T.w) || 1, Math.sign(T.h) || 1);
  g.drawImage(T.img, -Math.abs(T.w) / 2, -Math.abs(T.h) / 2, Math.abs(T.w), Math.abs(T.h));
  g.restore();
}
/* закончить: положить на слой или вернуть как было */
function edTEnd(no) {
  const T = ED.T;
  if (!T) return;
  ED.T = null;
  const l = edL(T.l);
  if (l) {
    if (no) {
      const g = edG(l.c);
      g.clearRect(0, 0, ED.w, ED.h);
      g.drawImage(T.before, 0, 0);
      edBump(l);
    } else {
      edTDraw(edG(l.c), T);
      edCommit(l, T.before, { all: 1 });
    }
  }
  edBtns();
}
/* точки рамки: углы, середины сторон, поворот */
const edTPts = (T, z) => {
  const w = T.w / 2,
    h = T.h / 2,
    c = Math.cos(T.r),
    s = Math.sin(T.r),
    R = (Math.sign(h) || 1) * (Math.abs(h) + 28 / z);
  return [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
    [0, -h],
    [w, 0],
    [0, h],
    [-w, 0],
    [0, -R]
  ].map(([x, y]) => [T.x + x * c - y * s, T.y + x * s + y * c]);
};
function edTBox(g, T, z) {
  const P = edTPts(T, z),
    r = 5 / z;
  g.strokeStyle = '#3df0ff';
  g.lineWidth = 1.5 / z;
  g.beginPath();
  P.slice(0, 4).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p));
  g.closePath();
  g.moveTo(...P[4]);
  g.lineTo(...P[8]);
  g.stroke();
  g.fillStyle = '#fff';
  for (const p of P) {
    g.beginPath();
    g.arc(p[0], p[1], r, 0, 6.283);
    g.fill();
    g.stroke();
  }
}
function edTDown(pt, z) {
  const T = ED.T,
    P = edTPts(T, z),
    near = P.findIndex(p => Math.hypot(p[0] - pt[0], p[1] - pt[1]) < 13 / z),
    loc = (x, y) => {
      const c = Math.cos(-T.r),
        s = Math.sin(-T.r);
      return [(x - T.x) * c - (y - T.y) * s, (x - T.x) * s + (y - T.y) * c];
    },
    s0 = { ...T };
  if (near === 8)
    return (q, e) => {
      T.r = Math.atan2(q[1] - T.y, q[0] - T.x) + Math.PI / 2;
      if (e.shiftKey) T.r = Math.round(T.r / 0.2618) * 0.2618;
    };
  if (near >= 0) {
    /* противоположная точка остаётся на месте */
    const o = P[[2, 3, 0, 1, 6, 7, 4, 5][near]];
    return (q, e) => {
      const c = Math.cos(s0.r),
        s = Math.sin(s0.r),
        dx = q[0] - o[0],
        dy = q[1] - o[1];
      let w = dx * c + dy * s,
        h = -dx * s + dy * c;
      if (near < 4) {
        w *= near === 1 || near === 2 ? 1 : -1;
        h *= near > 1 ? 1 : -1;
        if (!e.shiftKey) {
          const k = Math.max(0.01, (Math.abs(w / s0.w) + Math.abs(h / s0.h)) / 2);
          w = s0.w * k;
          h = s0.h * k;
        }
      } else if (near % 2) {
        w *= near === 5 ? 1 : -1;
        h = s0.h;
      } else {
        h *= near === 6 ? 1 : -1;
        w = s0.w;
      }
      if (Math.abs(w) < 2 || Math.abs(h) < 2) return;
      const ux = [-1, 1, 1, -1, 0, 1, 0, -1][near] * (w / 2),
        uy = [-1, -1, 1, 1, -1, 0, 1, 0][near] * (h / 2);
      Object.assign(T, { w, h, x: o[0] + ux * c - uy * s, y: o[1] + ux * s + uy * c });
    };
  }
  const [lx, ly] = loc(...pt);
  if (Math.abs(lx) <= Math.abs(T.w / 2) && Math.abs(ly) <= Math.abs(T.h / 2))
    return q => {
      T.x = s0.x + q[0] - pt[0];
      T.y = s0.y + q[1] - pt[1];
    };
  return null;
}

/* #фигуры, градиент, текст */
function edShape(g, k, a, b, even) {
  let [x, y] = a,
    w = b[0] - x,
    h = b[1] - y;
  if (even && k !== 'line' && k !== 'arrow') {
    const m = Math.max(Math.abs(w), Math.abs(h));
    w = m * (Math.sign(w) || 1);
    h = m * (Math.sign(h) || 1);
  }
  const s = ED.o.size;
  g.strokeStyle = g.fillStyle = ED.o.col;
  g.globalAlpha = ED.o.op / 100;
  g.lineWidth = s;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (k === 'rect') g.rect(x, y, w, h);
  else if (k === 'oval') g.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, 6.2832);
  else if (k === 'tri') {
    g.moveTo(x + w / 2, y);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.closePath();
  } else if (k === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.2 : 0.5,
        t = (i * Math.PI) / 5 - Math.PI / 2;
      g[i ? 'lineTo' : 'moveTo'](x + w / 2 + Math.cos(t) * w * r, y + h / 2 + Math.sin(t) * h * r);
    }
    g.closePath();
  } else {
    g.moveTo(x, y);
    g.lineTo(b[0], b[1]);
    if (k === 'arrow') {
      const t = Math.atan2(h, w),
        n = Math.max(14, s * 3);
      for (const q of [2.6, -2.6]) {
        g.moveTo(b[0], b[1]);
        g.lineTo(b[0] + Math.cos(t + q) * n, b[1] + Math.sin(t + q) * n);
      }
    }
    g.stroke();
    return;
  }
  ED.o.fill ? g.fill() : g.stroke();
}
function edGrad(g, a, b) {
  const o = ED.o,
    q =
      o.grad === 'rad'
        ? g.createRadialGradient(...a.slice(0, 2), 0, ...a.slice(0, 2), Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])))
        : g.createLinearGradient(a[0], a[1], b[0], b[1]);
  q.addColorStop(0, o.col);
  q.addColorStop(1, o.col2);
  g.globalAlpha = o.op / 100;
  g.fillStyle = q;
  g.fillRect(0, 0, ED.w, ED.h);
}
const edFont = px => `${ED.o.i ? 'italic ' : ''}${ED.o.b ? 'bold ' : ''}${px}px "${ED.o.font}", Arial, sans-serif`;
/* поле для текста прямо на холсте; готовый текст становится новым слоем */
function edText(pt) {
  edTextEnd();
  const t = document.createElement('textarea'),
    st = $('vtsg').getBoundingClientRect(),
    r = $('vtcv').getBoundingClientRect(),
    z = edZ();
  t.id = 'vttx';
  t.rows = 1;
  t._p = pt;
  t.placeholder = tr('Text');
  t.style.cssText = `left:${r.left - st.left + pt[0] * z}px;top:${r.top - st.top + pt[1] * z}px`;
  $('vtsg').appendChild(t);
  edTextLook();
  t.oninput = () => {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  };
  setTimeout(() => t.focus(), 30);
}
function edTextLook() {
  const t = $('vttx');
  if (!t) return;
  t.style.font = edFont(ED.o.ts * edZ());
  t.style.color = ED.o.col;
  t.oninput && t.oninput();
}
function edTextEnd(no) {
  const t = $('vttx');
  if (!t) return;
  const v = t.value.replace(/\s+$/, ''),
    p = t._p;
  t.remove();
  if (no || !v.trim()) return;
  edLayAdd(v.trim().slice(0, 24), l => {
    const g = edG(l.c);
    g.font = edFont(ED.o.ts);
    g.fillStyle = ED.o.col;
    g.globalAlpha = ED.o.op / 100;
    g.textBaseline = 'top';
    v.split('\n').forEach((s, i) => g.fillText(s, p[0], p[1] + i * ED.o.ts * 1.2));
    g.globalAlpha = 1;
  });
  edTool('move');
}

/* #слои: действия */
function edLayAdd(name, fn) {
  if (ED.L.length >= EDLAY) {
    toast(tr('Too many layers'));
    return false;
  }
  edStruct(() => {
    const l = edNew(edUid(), name || tr('Layer') + ' ' + ED.L.length);
    if (fn) fn(l);
    ED.L.splice(ED.L.findIndex(x => x.id === ED.cur) + 1, 0, l);
    ED.cur = l.id;
  });
  return true;
}
function edLayer(k) {
  const l = edL(),
    i = ED.L.indexOf(l);
  if (k === 'add') edLayAdd();
  else if (!l) return;
  else if (k === 'dup') edLayAdd(l.n, n => (Object.assign(n, { o: l.o, b: l.b, fx: l.fx }), edG(n.c).drawImage(l.c, 0, 0)));
  else if (k === 'del') {
    if (ED.L.length < 2) return edDo(g => g.clearRect(0, 0, ED.w, ED.h), { all: 1 });
    edStruct(() => {
      ED.L.splice(i, 1);
      ED.cur = ED.L[Math.max(0, i - 1)].id;
    });
  } else if (k === 'up' || k === 'down') {
    const j = i + (k === 'up' ? 1 : -1);
    if (j >= 0 && j < ED.L.length) edStruct(() => ([ED.L[i], ED.L[j]] = [ED.L[j], ED.L[i]]));
  } else if (k === 'merge' && i > 0)
    edStruct(() => {
      /* рисуем только эти два слоя: прозрачность, наложение и стиль верхнего сохраняются в картинке */
      const all = ED.L,
        b = all[i - 1],
        c = edMk(ED.w, ED.h);
      ED.L = [{ ...b, o: 1, b: 'source-over', fx: null, cl: 0, v: 1 }, { ...l, v: 1 }];
      edCompose(edG(c));
      ED.L = all;
      b.c = c;
      b.rv = ++ED.rv;
      all.splice(i, 1);
      ED.cur = b.id;
    });
  else if (k === 'flat')
    edStruct(() => {
      const c = edFlat(),
        b = ED.L[0];
      Object.assign(b, { c, o: 1, b: 'source-over', fx: null, cl: 0, v: 1, rv: ++ED.rv });
      ED.L = [b];
      ED.cur = b.id;
    });
  else if (k === 'clip') edStruct(() => (l.cl = l.cl ? 0 : 1));
  else if (k === 'fh' || k === 'fv')
    edDo(
      g => {
        const c = edCopy(l.c),
          b = edBounds(c);
        if (!b) return;
        g.clearRect(0, 0, ED.w, ED.h);
        g.save();
        k === 'fh' ? (g.translate(b.x * 2 + b.w, 0), g.scale(-1, 1)) : (g.translate(0, b.y * 2 + b.h), g.scale(1, -1));
        g.drawImage(c, 0, 0);
        g.restore();
      },
      { all: 1 }
    );
}
/* весь холст: новый размер, поворот, обрезка. draw(контекст, картинка слоя) */
function edCanvas(w, h, draw) {
  w = Math.round(edClamp(w, 16, EDMAX));
  h = Math.round(edClamp(h, 16, EDMAX));
  edStruct(() => {
    for (const l of ED.L) {
      const c = edMk(w, h),
        g = edG(c);
      g.imageSmoothingQuality = 'high';
      draw(g, l.c, w, h);
      l.c = c;
      l.rv = ++ED.rv;
    }
    ED.w = w;
    ED.h = h;
    edSel(null);
  });
  ED.view = { z: 1, x: 0, y: 0 };
}
const edRotate = () =>
  edCanvas(ED.h, ED.w, (g, c, w) => {
    g.translate(w, 0);
    g.rotate(Math.PI / 2);
    g.drawImage(c, 0, 0);
  });
function edCrop() {
  const b = ED.sb;
  if (!b) return toast(tr('Select an area first'));
  edCanvas(b.w, b.h, (g, c) => g.drawImage(c, -b.x, -b.y));
}

/* #фото, копирование, сохранение */
async function edPhotos(files, open) {
  const F = [...files].filter(f => /^image\//.test(f.type)).slice(0, 10);
  for (const f of F) {
    let B;
    try {
      B = await createImageBitmap(f);
    } catch (e) {
      /* SVG и редкие форматы */
      B = await new Promise(ok => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => ok(null);
        i.src = URL.createObjectURL(f);
      });
    }
    if (!B || !B.width) {
      toast(tr('Couldn’t open this file'));
      continue;
    }
    const k = Math.min(1, EDMAX / Math.max(B.width, B.height)),
      c = edMk(B.width * k, B.height * k),
      g = edG(c);
    g.imageSmoothingQuality = 'high';
    g.drawImage(B, 0, 0, c.width, c.height);
    const n = (f.name || tr('Photo')).replace(/\.\w+$/, '').slice(0, 24);
    if (open) {
      open = false;
      edStruct(() => {
        ED.w = c.width;
        ED.h = c.height;
        const l = edNew(edUid(), n);
        l.c = c;
        ED.L = [l];
        ED.cur = l.id;
        edSel(null);
      });
      ED.view = { z: 1, x: 0, y: 0 };
    } else edInsert(c, n);
  }
}
/* картинка новым слоем, сразу с рамкой, чтобы подвинуть и растянуть */
function edInsert(c, n) {
  if (!edLayAdd(n)) return;
  const k = Math.min(1, (ED.w * 0.95) / c.width, (ED.h * 0.95) / c.height),
    w = c.width * k,
    h = c.height * k;
  edTool('move');
  edTStart(c, { x: (ED.w - w) / 2, y: (ED.h - h) / 2, w, h });
}
/* скопировать выделенное (или слой) внутрь редактора и в буфер компьютера */
function edClip(all) {
  edTEnd();
  const l = edL();
  let c = all ? edFlat() : edCopy(l.c);
  if (ED.sel) {
    const g = edG(c);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(ED.sel, 0, 0);
  }
  const b = edBounds(c);
  if (!b) return false;
  c = edPart(c, b);
  ED.clip = c;
  try {
    navigator.clipboard
      .write([new ClipboardItem({ 'image/png': new Promise(ok => c.toBlob(ok, 'image/png')) })])
      .catch(() => {});
  } catch (e) {}
  toast(tr('Copied'));
  return true;
}
const edErase = () => edDo(g => g.clearRect(0, 0, ED.w, ED.h));
async function edPaste() {
  try {
    for (const x of await navigator.clipboard.read()) {
      const t = x.types.find(y => /^image\//.test(y));
      if (t) return edInsert(await edBmp(await x.getType(t)), tr('Photo'));
    }
  } catch (e) {}
  if (ED.clip) edInsert(ED.clip, tr('Photo'));
  else toast(tr('There is no picture to paste'));
}
const edBmp = async f => {
  const B = await createImageBitmap(f),
    k = Math.min(1, EDMAX / Math.max(B.width, B.height)),
    c = edMk(B.width * k, B.height * k);
  edG(c).drawImage(B, 0, 0, c.width, c.height);
  return c;
};
async function edSave(t) {
  edTEnd();
  let f;
  if (t === 'psd') f = edPsd();
  else {
    const c = edFlat();
    if (t === 'jpeg') {
      const g = edG(c);
      g.globalCompositeOperation = 'destination-over';
      g.fillStyle = '#fff';
      g.fillRect(0, 0, ED.w, ED.h);
    }
    f = await new Promise(ok => c.toBlob(ok, 'image/' + t, 0.95));
    if (t === 'webp' && f.type !== 'image/webp') t = 'png';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = 'voxelify-' + new Date().toISOString().slice(0, 10) + '.' + (t === 'jpeg' ? 'jpg' : t);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/* файл Photoshop: слои, прозрачность, наложение и имена остаются */
function edPsd() {
  const P = [],
    n = (v, b) => {
      const u = new Uint8Array(b);
      for (let i = b - 1; i >= 0; i--) {
        u[i] = v & 255;
        v = Math.floor(v / 256);
      }
      return u;
    },
    s = x => Uint8Array.from(x, c => c.charCodeAt(0)),
    len = A => A.reduce((a, b) => a + b.length, 0),
    W = ED.w,
    H = ED.h;
  P.push(s('8BPS'), n(1, 2), n(0, 6), n(3, 2), n(H, 4), n(W, 4), n(8, 2), n(3, 2), n(0, 4), n(0, 4));
  const R = [n(ED.L.length, 2)],
    C = [];
  for (const l of ED.L) {
    const b = edBounds(l.c) || { x: 0, y: 0, w: 1, h: 1 },
      d = edG(l.c).getImageData(b.x, b.y, b.w, b.h).data,
      q = b.w * b.h,
      u = new Uint8Array([...unescape(encodeURIComponent(l.n || 'Layer'))].map(c => c.charCodeAt(0)).slice(0, 60)),
      nm = new Uint8Array(Math.ceil((u.length + 1) / 4) * 4),
      un = [n(l.n.length, 4), ...[...Array(l.n.length)].map((_, i) => n(l.n.charCodeAt(i), 2)), ...(l.n.length % 2 ? [n(0, 2)] : [])];
    nm[0] = u.length;
    nm.set(u, 1);
    R.push(n(b.y, 4), n(b.x, 4), n(b.y + b.h, 4), n(b.x + b.w, 4), n(4, 2));
    for (const ch of [65535, 0, 1, 2]) R.push(n(ch, 2), n(q + 2, 4));
    R.push(s('8BIM'), s(EDBM[l.b][1]), n(Math.round(l.o * 255), 1), n(l.cl, 1), n(l.v ? 0 : 2, 1), n(0, 1));
    R.push(n(8 + nm.length + 12 + len(un), 4), n(0, 4), n(0, 4), nm, s('8BIM'), s('luni'), n(len(un), 4), ...un);
    for (const ch of [3, 0, 1, 2]) {
      const o = new Uint8Array(q + 2);
      for (let i = 0; i < q; i++) o[i + 2] = d[i * 4 + ch];
      C.push(o);
    }
  }
  let L = len(R) + len(C);
  const pad = L % 2;
  L += pad;
  P.push(n(L + 8, 4), n(L, 4), ...R, ...C, n(0, pad), n(0, 4), n(0, 2));
  const f = edMk(W, H),
    g = edG(f);
  g.drawImage(edFlat(), 0, 0);
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  for (let ch = 0; ch < 3; ch++) {
    const o = new Uint8Array(W * H);
    for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + ch];
    P.push(o);
  }
  return new Blob(P, { type: 'image/vnd.adobe.photoshop' });
}

/* #цвет и фильтры. Каждая функция меняет массив точек d (r, g, b, a) */
const edRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  edLum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
/* размытие: три прохода средним по квадрату почти не отличаются от Гаусса. Прозрачность учитывается, чтобы не было тёмной каймы */
function edBoxBlur(d, w, h, r, ry) {
  const n = w * h,
    F = [0, 1, 2, 3].map(c => {
      const f = new Float32Array(n);
      for (let i = 0; i < n; i++) f[i] = c < 3 ? (d[i * 4 + c] * d[i * 4 + 3]) / 255 : d[i * 4 + 3];
      return f;
    }),
    T = new Float32Array(n),
    line = (S, D, cnt, len, a, b, R) => {
      const k = 1 / (R * 2 + 1);
      for (let j = 0; j < cnt; j++) {
        const o = j * a;
        let s = S[o] * (R + 1);
        for (let i = 0; i < R; i++) s += S[o + Math.min(i, len - 1) * b];
        for (let i = 0; i < len; i++) {
          s += S[o + Math.min(len - 1, i + R) * b] - (i ? S[o + Math.max(0, i - R - 1) * b] : S[o]);
          D[o + i * b] = s * k;
        }
      }
    };
  r = Math.round(r);
  ry = ry == null ? r : Math.round(ry);
  for (const f of F)
    for (let p = 0; p < 3; p++) {
      if (r) line(f, T, h, w, w, 1, r);
      else T.set(f);
      if (ry) line(T, f, w, h, 1, w, ry);
      else f.set(T);
    }
  for (let i = 0; i < n; i++) {
    const al = F[3][i];
    for (let c = 0; c < 3; c++) d[i * 4 + c] = al > 0.5 ? (F[c][i] * 255) / al : 0;
    d[i * 4 + 3] = al;
  }
}
/* взять точки по новым местам: at(x, y) → откуда */
function edWarp(d, w, h, at) {
  const s = d.slice();
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const [u, v] = at(x, y),
        o = (Math.round(edClamp(v, 0, h - 1)) * w + Math.round(edClamp(u, 0, w - 1))) * 4;
      d[i] = s[o];
      d[i + 1] = s[o + 1];
      d[i + 2] = s[o + 2];
      d[i + 3] = s[o + 3];
    }
}
const edMap = (d, fn) => {
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) fn(i);
};
/* ползунки коррекции: ключ, название, от, до */
const EDC = [
  ['ex', 'Exposure', -100, 100],
  ['br', 'Brightness', -100, 100],
  ['co', 'Contrast', -100, 100],
  ['bl', 'Black point', 0, 200],
  ['mi', 'Midtones', -100, 100],
  ['wh', 'White point', 55, 255],
  ['sa', 'Saturation', -100, 100],
  ['vi', 'Vibrance', -100, 100],
  ['hu', 'Hue', -180, 180],
  ['te', 'Temperature', -100, 100],
  ['ti', 'Tint', -100, 100]
];
function edAdjust(d, v) {
  const E = 2 ** (v.ex / 50),
    K = v.co >= 0 ? 1 + v.co / 50 : 1 + v.co / 110,
    G = 2 ** (-v.mi / 60),
    wh = Math.max(v.wh, v.bl + 5),
    T = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    let x = edClamp((i - v.bl) / (wh - v.bl), 0, 1) ** G;
    x = (x * E - 0.5) * K + 0.5 + v.br / 200;
    T[i] = x * 255;
  }
  /* поворот оттенка вокруг серой оси */
  const a = (v.hu * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a) * 0.57735,
    k = (1 - c) / 3,
    S = 1 + v.sa / 100;
  edMap(d, i => {
    let r = T[d[i]] + v.te * 0.4 + v.ti * 0.15,
      g = T[d[i + 1]] - v.ti * 0.3,
      b = T[d[i + 2]] - v.te * 0.4 + v.ti * 0.15;
    if (v.hu) [r, g, b] = [(c + k) * r + (k - s) * g + (k + s) * b, (k + s) * r + (c + k) * g + (k - s) * b, (k - s) * r + (k + s) * g + (c + k) * b];
    const m = edLum(r, g, b),
      q = Math.max(0, S * (v.vi ? 1 + (v.vi / 100) * (1 - (Math.max(r, g, b) - Math.min(r, g, b)) / 255) : 1));
    d[i] = m + (r - m) * q;
    d[i + 1] = m + (g - m) * q;
    d[i + 2] = m + (b - m) * q;
  });
}
/* цвет одним нажатием */
const EDQ = {
  auto: [
    'Auto levels',
    d => {
      for (let c = 0; c < 3; c++) {
        const H = new Uint32Array(256);
        let n = 0;
        edMap(d, i => (H[d[i + c]]++, n++));
        let lo = 0,
          hi = 255;
        for (let s = 0; lo < 254 && (s += H[lo]) < n * 0.005; ) lo++;
        for (let s = 0; hi > lo + 1 && (s += H[hi]) < n * 0.005; ) hi--;
        edMap(d, i => (d[i + c] = ((d[i + c] - lo) * 255) / (hi - lo)));
      }
    }
  ],
  bw: ['Black and white', d => edMap(d, i => (d[i] = d[i + 1] = d[i + 2] = edLum(d[i], d[i + 1], d[i + 2])))],
  sepia: [
    'Sepia',
    d =>
      edMap(d, i => {
        const m = edLum(d[i], d[i + 1], d[i + 2]);
        d[i] = m * 1.1 + 24;
        d[i + 1] = m * 0.95 + 8;
        d[i + 2] = m * 0.75;
      })
  ],
  inv: ['Invert colors', d => edMap(d, i => [0, 1, 2].forEach(c => (d[i + c] = 255 - d[i + c])))],
  gmap: [
    'Gradient map',
    d => {
      const A = edRgb(ED.o.col),
        B = edRgb(ED.o.col2);
      edMap(d, i => {
        const m = edLum(d[i], d[i + 1], d[i + 2]) / 255;
        for (let c = 0; c < 3; c++) d[i + c] = A[c] + (B[c] - A[c]) * m;
      });
    }
  ]
};
/* фильтры с силой p от 1 до 100: ключ → [название, функция(d, w, h, p)] */
const EDF = {
  blur: ['Blur', (d, w, h, p) => edBoxBlur(d, w, h, p * 0.4)],
  motion: ['Motion blur', (d, w, h, p) => edBoxBlur(d, w, h, p * 0.5, 0)],
  zoom: [
    'Zoom blur',
    (d, w, h, p) => {
      const s = d.slice(),
        N = 14;
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          const S = [0, 0, 0, 0];
          for (let k = 0; k < N; k++) {
            const z = 1 - ((k / N) * p) / 250,
              o = (Math.round(h / 2 + (y - h / 2) * z) * w + Math.round(w / 2 + (x - w / 2) * z)) * 4;
            for (let c = 0; c < 4; c++) S[c] += s[o + c] || 0;
          }
          for (let c = 0; c < 4; c++) d[i + c] = S[c] / N;
        }
    }
  ],
  sharp: [
    'Sharpen',
    (d, w, h, p) => {
      const s = d.slice();
      edBoxBlur(s, w, h, 1);
      edMap(d, i => [0, 1, 2].forEach(c => (d[i + c] += ((d[i + c] - s[i + c]) * p) / 20)));
    }
  ],
  noise: [
    'Noise',
    (d, w, h, p) =>
      edMap(d, i => {
        const n = (Math.random() - 0.5) * p * 2;
        for (let c = 0; c < 3; c++) d[i + c] += n;
      })
  ],
  pixel: [
    'Pixels',
    (d, w, h, p) => {
      const n = 2 + Math.round(p / 2);
      edWarp(d, w, h, (x, y) => [x - (x % n) + n / 2, y - (y % n) + n / 2]);
    }
  ],
  emboss: [
    'Emboss',
    (d, w, h, p) => {
      const s = d.slice(),
        o = (w + 1) * 4;
      edMap(d, i => {
        const n = edLum(s[i] - (s[i - o] || 0), s[i + 1] - (s[i - o + 1] || 0), s[i + 2] - (s[i - o + 2] || 0));
        d[i] = d[i + 1] = d[i + 2] = 128 + (n * p) / 25;
      });
    }
  ],
  edges: [
    'Neon edges',
    (d, w, h, p) => {
      const s = d.slice(),
        C = edRgb(ED.o.col);
      edMap(d, i => {
        const L = o => edLum(s[i + o] || 0, s[i + o + 1] || 0, s[i + o + 2] || 0),
          e = Math.min(1, (Math.hypot(L(4) - L(-4), L(w * 4) - L(-w * 4)) * p) / 5000);
        for (let c = 0; c < 3; c++) d[i + c] = C[c] * e + Math.max(0, e - 0.7) * 255;
      });
    }
  ],
  post: [
    'Posterize',
    (d, w, h, p) => {
      const n = Math.max(1, Math.round(12 - p / 9));
      edMap(d, i => [0, 1, 2].forEach(c => (d[i + c] = (Math.round((d[i + c] / 255) * n) * 255) / n)));
    }
  ],
  thr: ['Threshold', (d, w, h, p) => edMap(d, i => (d[i] = d[i + 1] = d[i + 2] = edLum(d[i], d[i + 1], d[i + 2]) > p * 2.55 ? 255 : 0))],
  vig: [
    'Vignette',
    (d, w, h, p) => {
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          const e = 1 - edClamp(Math.hypot((x / w - 0.5) * 2, (y / h - 0.5) * 2) - 0.45, 0, 1) * (p / 75);
          for (let c = 0; c < 3; c++) d[i + c] *= Math.max(0, e);
        }
    }
  ],
  oil: [
    'Oil paint',
    (d, w, h, p) => {
      /* из четырёх квадратов вокруг точки берётся самый ровный: так получаются мазки */
      const r = 2 + Math.round(p / 25),
        s = d.slice();
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          if (!s[i + 3]) continue;
          let bv = Infinity,
            B = null;
          for (const [qx, qy] of [
            [-r, -r],
            [0, -r],
            [-r, 0],
            [0, 0]
          ]) {
            let n = 0,
              R = 0,
              G = 0,
              U = 0,
              Q = 0,
              m = 0;
            for (let j = 0; j <= r; j += 2)
              for (let k = 0; k <= r; k += 2) {
                const X = x + qx + k,
                  Y = y + qy + j;
                if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
                const o = (Y * w + X) * 4,
                  l = s[o] + s[o + 1] + s[o + 2];
                R += s[o];
                G += s[o + 1];
                U += s[o + 2];
                m += l;
                Q += l * l;
                n++;
              }
            const v = n ? Q / n - (m / n) ** 2 : Infinity;
            if (v < bv) {
              bv = v;
              B = [R / n, G / n, U / n];
            }
          }
          if (B) [d[i], d[i + 1], d[i + 2]] = B;
        }
    }
  ],
  glitch: [
    'Glitch',
    (d, w, h, p) => {
      const s = d.slice(),
        k = Math.max(1, Math.round(p / 5));
      for (let y = 0, i = 0; y < h; y++) {
        const j = Math.sin(Math.floor(y / 14) * 91.7) > 0.75 ? Math.round(Math.sin(Math.floor(y / 14) * 37) * p * 0.8) : 0;
        for (let x = 0; x < w; x++, i += 4) {
          const o = q => (y * w + edClamp(x + j + q, 0, w - 1)) * 4;
          d[i] = s[o(-k)];
          d[i + 1] = s[o(0) + 1];
          d[i + 2] = s[o(k) + 2];
          d[i + 3] = Math.max(s[o(-k) + 3], s[o(0) + 3], s[o(k) + 3]);
        }
      }
    }
  ],
  wave: ['Wave', (d, w, h, p) => edWarp(d, w, h, (x, y) => [x + Math.sin(y / 28) * p * 0.3, y + Math.sin(x / 34) * p * 0.3])],
  twirl: [
    'Twirl',
    (d, w, h, p) => {
      const R = Math.min(w, h) / 2;
      edWarp(d, w, h, (x, y) => {
        const X = x - w / 2,
          Y = y - h / 2,
          r = Math.hypot(X, Y);
        if (r >= R) return [x, y];
        const t = (1 - r / R) ** 2 * (p / 12);
        return [w / 2 + X * Math.cos(t) - Y * Math.sin(t), h / 2 + X * Math.sin(t) + Y * Math.cos(t)];
      });
    }
  ],
  clouds: [
    'Clouds',
    (d, w, h, p) => {
      const A = edRgb(ED.o.col),
        B = edRgb(ED.o.col2),
        R = new Float32Array(65536).map(() => Math.random()),
        at = (x, y) => R[((y & 255) << 8) | (x & 255)],
        sm = t => t * t * (3 - 2 * t);
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          let v = 0,
            a = 0.5,
            f = 1 / (20 + p * 4);
          for (let k = 0; k < 5; k++, a /= 2, f *= 2) {
            const X = x * f + k * 37,
              Y = y * f + k * 17,
              u = Math.floor(X),
              t = Math.floor(Y),
              q = sm(X - u),
              e = sm(Y - t);
            v += a * ((at(u, t) * (1 - q) + at(u + 1, t) * q) * (1 - e) + (at(u, t + 1) * (1 - q) + at(u + 1, t + 1) * q) * e);
          }
          for (let c = 0; c < 3; c++) d[i + c] = A[c] + (B[c] - A[c]) * edClamp(v * 1.6 - 0.3, 0, 1);
          d[i + 3] = 255;
        }
    }
  ]
};
/* применить функцию к точкам слоя */
const edPix = fn => (g, l) => {
  const I = g.getImageData(0, 0, ED.w, ED.h);
  fn(I.data, ED.w, ED.h);
  g.putImageData(I, 0, 0);
};
/* окошко с ползунками и живым предпросмотром. rows: [ключ, название, от, до, сейчас], fn(точки, ширина, высота, значения) */
function edPanel(title, rows, fn) {
  edPanelEnd();
  edTEnd();
  const l = edL();
  if (!l) return;
  const v = Object.fromEntries(rows.map(r => [r[0], r[4]])),
    P = $('vtpn');
  P.innerHTML = `<b>${esc(tr(title))}</b>${rows.map(r => `<label><span>${esc(tr(r[1]))}<i>${r[4]}</i></span><input type="range" data-ek="${r[0]}" min="${r[2]}" max="${r[3]}" value="${r[4]}"></label>`).join('')}<div class="vtrow"><button class="tg" data-ed="pno">${esc(tr('Cancel'))}</button><button class="tg on" data-ed="pok">${esc(tr('Apply'))}</button></div>`;
  P.hidden = false;
  let q = 0;
  const show = () => {
    q = 0;
    const c = edCopy(l.c);
    edPix((d, w, h) => fn(d, w, h, v))(edG(c));
    if (ED.sel) {
      const g = edG(c);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(ED.sel, 0, 0);
      const b = edCopy(l.c),
        k = edG(b);
      k.globalCompositeOperation = 'destination-out';
      k.drawImage(ED.sel, 0, 0);
      k.globalCompositeOperation = 'lighter';
      k.drawImage(c, 0, 0);
      ED.pv = { l: l.id, c: b };
    } else ED.pv = { l: l.id, c };
    edPaint();
  };
  P.oninput = e => {
    const t = e.target;
    if (!t.dataset.ek) return;
    v[t.dataset.ek] = +t.value;
    t.parentNode.querySelector('i').textContent = t.value;
    clearTimeout(q);
    q = setTimeout(show, ED.w * ED.h > 1.5e6 ? 120 : 20);
  };
  ED.ok = () => {
    clearTimeout(q);
    show();
    const c = ED.pv.c;
    edPanelEnd();
    /* предпросмотр уже учёл выделение */
    if (edL(l.id))
      edDo(
        g => {
          g.clearRect(0, 0, ED.w, ED.h);
          g.drawImage(c, 0, 0);
        },
        { all: 1 }
      );
  };
  show();
}
function edPanelEnd() {
  ED.pv = null;
  ED.ok = null;
  const P = $('vtpn');
  if (P) {
    P.hidden = true;
    P.innerHTML = '';
    P.oninput = null;
  }
  edPaint();
}
/* стиль слоя: тень, свечение, обводка */
function edStyle() {
  edPanelEnd();
  const l = edL();
  if (!l) return;
  const f = { s: 0, g: 0, o: 0, c: ED.o.col, ...(l.fx || {}) },
    was = l.fx,
    P = $('vtpn');
  P.innerHTML = `<b>${esc(tr('Layer style'))}</b>${[
    ['s', 'Shadow', 60],
    ['g', 'Glow', 80],
    ['o', 'Outline', 24]
  ]
    .map(
      r =>
        `<label><span>${esc(tr(r[1]))}<i>${f[r[0]]}</i></span><input type="range" data-ek="${r[0]}" min="0" max="${r[2]}" value="${f[r[0]]}"></label>`
    )
    .join(
      ''
    )}<label class="vtcl"><span>${esc(tr('Color'))}</span><input type="color" data-ek="c" value="${f.c}"></label><div class="vtrow"><button class="tg" data-ed="pno">${esc(tr('Cancel'))}</button><button class="tg on" data-ed="pok">${esc(tr('Apply'))}</button></div>`;
  P.hidden = false;
  P.oninput = e => {
    const k = e.target.dataset.ek;
    if (!k) return;
    f[k] = k === 'c' ? e.target.value : +e.target.value;
    if (k !== 'c') e.target.parentNode.querySelector('i').textContent = e.target.value;
    l.fx = { ...f };
    edPaint();
  };
  ED.no = () => (l.fx = was);
  ED.ok = () => {
    ED.no = null;
    l.fx = was;
    edPanelEnd();
    edStruct(() => (l.fx = f.s || f.g || f.o ? { ...f } : null));
  };
}
/* вырезать человека: фон на слое становится прозрачным. Всё считается на этом устройстве */
async function edPerson() {
  edTEnd();
  const l = edL();
  if (!l) return;
  toast(tr('Loading…'));
  try {
    const seg = await segLoad(),
      c = edMk(ED.w, ED.h),
      g = edG(c);
    g.fillStyle = '#777';
    g.fillRect(0, 0, ED.w, ED.h);
    g.drawImage(l.c, 0, 0);
    const r = seg.segmentForVideo(c, performance.now()),
      m = r.confidenceMasks[r.confidenceMasks.length - 1],
      A = m.getAsFloat32Array(),
      k = edMk(m.width, m.height),
      I = new ImageData(m.width, m.height);
    for (let i = 0; i < A.length; i++) I.data[i * 4 + 3] = edClamp((A[i] - 0.35) * 850, 0, 255);
    edG(k).putImageData(I, 0, 0);
    if (r.close) r.close();
    if (ED.cur !== l.id) ED.cur = l.id;
    edDo(q => {
      q.globalCompositeOperation = 'destination-in';
      q.imageSmoothingQuality = 'high';
      q.drawImage(k, 0, 0, ED.w, ED.h);
      q.globalCompositeOperation = 'source-over';
    });
  } catch (e) {
    toast(tr('Couldn’t load. Check the internet and try again.'));
  }
}

/* #окно редактора */
const edZ = () => {
  const c = $('vtcv');
  return c ? Math.max(0.01, c.getBoundingClientRect().width / ED.w) : 1;
};
/* масштаб и сдвиг холста; z = 1 — холст помещается целиком */
function edView() {
  const s = $('vtsg'),
    w = $('vtvw');
  if (!s || !w) return;
  const k = Math.min((s.clientWidth - 16) / ED.w, (s.clientHeight - 16) / ED.h) * ED.view.z,
    W = Math.max(1, ED.w * k),
    H = Math.max(1, ED.h * k);
  w.style.width = W + 'px';
  w.style.height = H + 'px';
  w.style.transform = `translate(${(s.clientWidth - W) / 2 + ED.view.x}px,${(s.clientHeight - H) / 2 + ED.view.y}px)`;
  $('vtzm').textContent = Math.round(k * 100) + '%';
}
/* приблизить к точке экрана */
function edZoom(f, cx, cy) {
  const s = $('vtsg').getBoundingClientRect(),
    v = ED.view,
    z = edClamp(v.z * f, 0.2, 24),
    q = z / v.z,
    x = (cx == null ? s.left + s.width / 2 : cx) - s.left - s.width / 2,
    y = (cy == null ? s.top + s.height / 2 : cy) - s.top - s.height / 2;
  v.x = x - (x - v.x) * q;
  v.y = y - (y - v.y) * q;
  v.z = z;
  edView();
  ED.ants = null;
  edOver();
}
function edMount(b) {
  if (!ED.L.length) edReset();
  b.classList.add('edf');
  const m = (k, t) => `<button class="g" data-ed="m" data-m="${k}">${esc(tr(t))}</button>`,
    i = (k, ic, t) => `<button class="g" data-ed="${k}" aria-label="${esc(tr(t))}" title="${esc(tr(t))}">${ico(ic)}</button>`;
  b.innerHTML = `<div id="vted"><div class="vtbar">${m('file', 'File')}${m('edit', 'Edit')}${m('color', 'Color')}${m('filt', 'Filters')}${m('lay', 'Layer')}<span class="clgap"></span>${i('undo', 'undo', 'Undo')}${i('redo', 'redo', 'Redo')}${i('z-', 'minus', 'Smaller')}<button class="g vtz" id="vtzm" data-ed="z0">100%</button>${i('z+', 'plus', 'Larger')}${i('lays', 'e_lay', 'Layers')}${i('full', 'max', 'Full screen')}<button class="tg" data-vt="x">${esc(tr(vgHost() ? 'End for everyone' : 'Close'))}</button></div><div class="vtopt" id="vtopt"></div><div class="vttl" id="vttl">${EDT.map(([k, ic, t, h]) => `<button class="g" data-et="${k}" aria-label="${esc(tr(t))}" title="${esc(tr(t))} (${h})">${ico(ic)}</button>`).join('')}</div><div id="vtsg"><div id="vtvw"><canvas id="vtcv"></canvas><canvas id="vtov"></canvas></div><div id="vtpn" hidden></div></div><div id="vtpal" hidden></div><div class="vtly" id="vtly"></div><input type="file" id="vtfl" accept="image/*" multiple hidden></div>`;
  $('vtcv').width = $('vtov').width = ED.w;
  $('vtcv').height = $('vtov').height = ED.h;
  edPointer();
  edTool(ED.tool);
  edList();
  edBtns();
  if (window.ResizeObserver) new ResizeObserver(() => edView()).observe($('vtsg'));
  $('vtfl').onchange = e => {
    edPhotos(e.target.files, ED.asNew);
    e.target.value = '';
  };
  edView();
  edPaint();
}
function edBtns() {
  const q = k => document.querySelector(`#vted [data-ed="${k}"]`);
  if (!q('undo')) return;
  q('undo').disabled = !ED.undo.length && !ED.T;
  q('redo').disabled = !ED.redo.length;
  const o = $('vtopt'),
    t = !!ED.T;
  if (o && o._t !== t) edOpts();
}
/* сменить инструмент */
function edTool(k) {
  if (k !== ED.tool) {
    edTEnd();
    edTextEnd();
  }
  ED.tool = k;
  document.querySelectorAll('#vttl [data-et]').forEach(b => b.classList.toggle('on', b.dataset.et === k));
  if ($('vtsg')) $('vtsg').dataset.t = k;
  edOpts();
  edOver();
}
/* #палитра цветов: большое поле, полоса оттенков, готовые цвета, недавние и код цвета. k — какой цвет меняем: col (основной) или col2 (второй); h, s, v — его место на поле */
const EDP = { on: false, k: 'col', h: 0, s: 0, v: 0 };
/* поставить ползунки палитры на выбранный цвет */
function edPalSync() {
  const c = ED.o[EDP.k];
  if (hsvHex(EDP.h, EDP.s, EDP.v) === c) return;
  const [h, s, v] = rgb2hsv(...hex2rgb(c));
  if (s && v) EDP.h = h;
  EDP.s = s;
  EDP.v = v;
}
/* взять цвет. keep — запомнить его среди недавних */
function edColSet(c, keep) {
  ED.o[EDP.k] = c;
  if (keep) colKeep(c);
  edOpts();
  edTextLook();
}
/* нарисовать палитру. Поле и полоса остаются на месте, чтобы их можно было тянуть */
function edPal() {
  const B = $('vtpal');
  if (!B) return;
  B.hidden = !EDP.on || !/brush|fill|grad|shape|text|pick/.test(ED.tool);
  if (B.hidden) return;
  edPalSync();
  if (!B.firstChild) {
    B.innerHTML = `<div class="vtph"><button class="vtpc" data-ed="palk" data-k="col" aria-label="${esc(tr('Color'))}" title="${esc(tr('Color'))}"></button><button class="vtpc" data-ed="palk" data-k="col2" aria-label="${esc(tr('Second color'))}" title="${esc(tr('Second color'))}"></button><button class="g" data-ed="swap" aria-label="${esc(tr('Swap colors'))}" title="${esc(tr('Swap colors'))} (X)">${ico('repeat')}</button><input class="num txt" id="vtphx" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${esc(tr('Color code'))}"><button class="g" data-ed="pal" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="vtpf" data-pf="sv"><i></i></div><div class="vtpf vtphue" data-pf="h"><i></i></div><div class="vtpg">${colCells(COLS, 'data-ed="palc"')}</div><small>${esc(tr('Recent colors'))}</small><div class="vtpg" id="vtplast"></div>`;
    B.querySelectorAll('[data-pf]').forEach(f => {
      const go = e => {
        const r = f.getBoundingClientRect(),
          x = edClamp((e.clientX - r.left) / r.width, 0, 1),
          y = edClamp((e.clientY - r.top) / r.height, 0, 1);
        if (f.dataset.pf === 'h') {
          EDP.h = x * 359.9;
          /* у серого и чёрного оттенка не видно: сразу берём сочный */
          if (EDP.s < 0.05 || EDP.v < 0.05) EDP.s = EDP.v = 1;
        } else {
          EDP.s = x;
          EDP.v = 1 - y;
        }
        edColSet(hsvHex(EDP.h, EDP.s, EDP.v), e.type === 'pointerup');
      };
      let on = false;
      f.onpointerdown = e => {
        on = true;
        f.setPointerCapture(e.pointerId);
        go(e);
      };
      f.onpointermove = e => on && go(e);
      f.onpointerup = e => {
        if (on) go(e);
        on = false;
      };
      f.onpointercancel = () => (on = false);
    });
    $('vtphx').oninput = e => {
      let c = e.target.value.trim().replace(/^#/, '').toLowerCase();
      if (/^[0-9a-f]{3}$/.test(c) && e.inputType === 'insertFromPaste') c = c.replace(/./g, '$&$&');
      if (/^[0-9a-f]{6}$/.test(c)) edColSet('#' + c, true);
    };
  }
  const c = ED.o[EDP.k],
    sv = B.querySelector('[data-pf=sv]'),
    hu = B.querySelector('[data-pf=h]'),
    hx = $('vtphx');
  B.style.setProperty('--h', hsvHex(EDP.h, 1, 1));
  B.style.setProperty('--c', c);
  Object.assign(sv.firstChild.style, { left: EDP.s * 100 + '%', top: (1 - EDP.v) * 100 + '%' });
  hu.firstChild.style.left = EDP.h / 3.6 + '%';
  if (document.activeElement !== hx) hx.value = c;
  B.querySelectorAll('.vtpc').forEach(b => {
    b.style.setProperty('--c', ED.o[b.dataset.k]);
    b.classList.toggle('on', b.dataset.k === EDP.k);
  });
  $('vtplast').innerHTML = colCells(colLast(), 'data-ed="palc"');
}
/* строка настроек выбранного инструмента */
function edOpts() {
  edPal();
  const B = $('vtopt'),
    o = ED.o,
    k = ED.tool;
  if (!B) return;
  B._t = !!ED.T;
  const rg = (f, t, a, b) =>
      `<label><span>${esc(tr(t))}</span><input type="range" data-eo="${f}" min="${a}" max="${b}" value="${o[f]}"><i>${o[f]}</i></label>`,
    sl = (f, t, L) =>
      `<label><span>${esc(tr(t))}</span><select data-eo="${f}" class="num txt">${L.map(([v, n]) => `<option value="${v}"${o[f] === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`,
    ck = (f, t) => `<button class="tg${o[f] ? ' on' : ''}" data-ed="ck" data-f="${f}">${esc(tr(t))}</button>`,
    bt = (e, t, on) => `<button class="tg${on ? ' on' : ''}" data-ed="${e}">${esc(tr(t))}</button>`,
    T = L => L.map(([v, n]) => [v, tr(n)]);
  let h = '';
  if (/brush|fill|grad|shape|text|pick/.test(k))
    h += `<span class="vtcs">${[
      ['col', 'Color'],
      ['col2', 'Second color']
    ]
      .map(([f, t]) => `<button class="vtpc${EDP.on && EDP.k === f ? ' on' : ''}" data-ed="pal" data-k="${f}" style="--c:${o[f]}" aria-label="${esc(tr(t))}" title="${esc(tr(t))}"></button>`)
      .join('')}${['#ff4fd8', '#3df0ff', '#ffd36b', '#7dff9a', '#ffffff', '#000000'].map(c => `<button class="vtcol${c === o.col ? ' on' : ''}" data-ed="col" data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</span>`;
  if (k === 'brush')
    h += sl(
      'kind',
      'Brush',
      T([
        ['neon', 'Neon'],
        ['pen', 'Plain brush'],
        ['spray', 'Spray']
      ])
    );
  if (/brush|erase|clone|heal|ret|smudge|liq|shape/.test(k)) h += rg('size', 'Size', 1, 300);
  if (k === 'text') {
    h += rg('ts', 'Size', 8, 400);
    h += sl('font', 'Font', ['Arial', 'Georgia', 'Impact', 'Courier New', 'Comic Sans MS', 'Times New Roman', 'Verdana', 'Trebuchet MS'].map(f => [f, f]).concat(Object.keys(VXF).map(k => ['vx-' + k, tr(VXF[k][0])])));
    h += ck('b', 'Bold') + ck('i', 'Italic');
  }
  if (/brush|erase|fill|grad|shape|text|clone|ret|smudge|liq/.test(k)) h += rg('op', 'Opacity', 1, 100);
  if (/brush|erase/.test(k)) {
    if (k === 'erase' || o.kind === 'pen') h += rg('hard', 'Hardness', 0, 100);
    h +=
      rg('smooth', 'Smoothing', 0, 100) +
      sl(
        'sym',
        'Symmetry',
        T([
          ['', 'No symmetry'],
          ['x', 'Mirror'],
          ['m', 'Mandala']
        ])
      );
  }
  if (/fill|wand/.test(k)) h += rg('tol', 'Tolerance', 0, 200);
  if (k === 'grad')
    h += sl(
      'grad',
      'Mode',
      T([
        ['lin', 'Linear'],
        ['rad', 'Radial']
      ])
    );
  if (k === 'shape')
    h +=
      sl(
        'shape',
        'Shapes',
        T([
          ['rect', 'Rectangle'],
          ['oval', 'Oval'],
          ['tri', 'Triangle'],
          ['star', 'Star'],
          ['line', 'Line'],
          ['arrow', 'Arrow']
        ])
      ) + ck('fill', 'Filled');
  if (k === 'ret')
    h += sl(
      'ret',
      'Mode',
      T([
        ['dodge', 'Lighten'],
        ['burn', 'Darken'],
        ['sat', 'Saturate'],
        ['desat', 'Desaturate'],
        ['blur', 'Blur'],
        ['sharp', 'Sharpen']
      ])
    );
  if (k === 'clone') h += bt('src', 'Set the source', !ED.src);
  if (/rsel|osel|lasso|wand/.test(k))
    h += bt('all', 'Select all') + bt('none', 'Deselect') + bt('inv', 'Invert the selection') + bt('rem', 'Remove the object');
  if (k === 'move') h += ED.T ? bt('tok', 'Done', true) + bt('tno', 'Cancel') : bt('fh', 'Flip horizontally') + bt('fv', 'Flip vertically');
  B.innerHTML = h;
  B.hidden = !h;
}
/* панель слоёв: сверху вниз */
function edList() {
  const b = $('vtly');
  if (!b) return;
  const l = edL() || { o: 1, b: '' },
    i = (k, ic, t) => `<button class="g" data-ed="${k}" aria-label="${esc(tr(t))}" title="${esc(tr(t))}">${ico(ic)}</button>`;
  b.innerHTML = `<div class="vtlh"><select class="num txt" data-lb aria-label="${esc(tr('Blending'))}">${Object.entries(EDBM)
    .map(([k, n]) => `<option value="${k}"${k === l.b ? ' selected' : ''}>${esc(tr(n[0]))}</option>`)
    .join('')}</select><input type="range" data-lo min="0" max="100" value="${Math.round(l.o * 100)}" aria-label="${esc(tr('Opacity'))}"></div><div class="vtll">${[...ED.L]
    .reverse()
    .map(
      x =>
        `<div class="vtl${x.id === ED.cur ? ' on' : ''}${x.v ? '' : ' off'}" data-l="${esc(x.id)}">${x.cl ? '<em>↳</em>' : ''}<button class="g" data-ed="eye" aria-label="${esc(tr(x.v ? 'Hide' : 'Show'))}">${ico(x.v ? 'eye' : 'eyeoff')}</button><canvas width="48" height="30"></canvas><b>${esc(x.n)}</b></div>`
    )
    .join(
      ''
    )}</div><div class="vtlf">${i('add', 'plus', 'Add a layer')}${i('dup', 'copy', 'Duplicate')}${i('up', 'chev', 'Move up')}${i('down', 'chev', 'Move down')}${i('style', 'spark', 'Layer style')}${i('del', 'trash', 'Delete')}</div>`;
  edThumbs();
}
let edTh = 0;
function edThumbs() {
  if (edTh) return;
  edTh = setTimeout(() => {
    edTh = 0;
    document.querySelectorAll('#vtly .vtl').forEach(d => {
      const l = edL(d.dataset.l),
        c = d.querySelector('canvas');
      if (!l || c._rv === l.rv) return;
      c._rv = l.rv;
      const g = edG(c),
        k = Math.min(48 / ED.w, 30 / ED.h);
      g.clearRect(0, 0, 48, 30);
      g.drawImage(l.c, (48 - ED.w * k) / 2, (30 - ED.h * k) / 2, ED.w * k, ED.h * k);
    });
  }, 250);
}
if (!IC.eye) IC.eye = '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>';

/* меню сверху */
function edMenu(k, b) {
  const r = b.getBoundingClientRect(),
    I = (ic, l, f, x) => ({ ic, l: tr(l), f, ...(x || {}) }),
    size = (w, h) => ({
      ic: 'image',
      l: w + ' × ' + h,
      f: () =>
        edStruct(() => {
          const u = ED.undo,
            q = ED.redo;
          edReset(w, h);
          ED.undo = u;
          ED.redo = q;
        })
    }),
    M = {
      file: () => [
        I('image', 'Add photos', () => ((ED.asNew = false), $('vtfl').click())),
        I('folder', 'Open a photo as a new canvas', () => ((ED.asNew = true), $('vtfl').click())),
        I('plus', 'New canvas', () =>
          setTimeout(
            () => showMenu(r.left, r.bottom + 4, [size(1280, 720), size(1920, 1080), size(1080, 1080), size(1080, 1920), size(512, 512)]),
            0
          )
        ),
        { sep: 1 },
        ...[
          ['png', 'PNG'],
          ['jpeg', 'JPG'],
          ['webp', 'WebP'],
          ['psd', 'PSD (Photoshop)']
        ].map(([t, n]) => ({ ic: 'dl', l: trf('Save as {f}', { f: n }), f: () => edSave(t) }))
      ],
      edit: () => [
        I('scissors', 'Cut', () => edAct('cut')),
        I('copy', 'Copy', () => edClip()),
        I('copy', 'Copy all layers', () => edClip(true)),
        I('image', 'Paste', edPaste),
        { sep: 1 },
        I('e_rect', 'Select all', () => edAct('all')),
        I('x', 'Deselect', () => edAct('none')),
        I('repeat', 'Invert the selection', () => edAct('inv')),
        { sep: 1 },
        I('scissors', 'Crop to the selection', edCrop),
        I('max', 'Image size', () =>
          svAsk('Image size', ED.w + '×' + ED.h, '1280×720', v => {
            const m = v.match(/(\d+)\D+(\d+)/);
            if (m) edCanvas(+m[1], +m[2], (g, c, w, h) => g.drawImage(c, 0, 0, w, h));
          })
        ),
        I('redo', 'Rotate the canvas', edRotate),
        I('e_grad', 'Grid', () => ((ED.grid = !ED.grid), edOver()), { on: ED.grid })
      ],
      color: () => [
        I('sliders', 'Color correction', () =>
          edPanel(
            'Color correction',
            EDC.map(c => [...c, c[0] === 'wh' ? 255 : 0]),
            (d, w, h, v) => edAdjust(d, v)
          )
        ),
        { sep: 1 },
        ...Object.values(EDQ).map(([n, f]) => I('palette', n, () => edDo(edPix(f))))
      ],
      filt: () =>
        Object.values(EDF).map(([n, f]) =>
          I('spark', n, () => edPanel(n, [['p', 'Strength', 1, 100, 30]], (d, w, h, v) => f(d, w, h, v.p)))
        ),
      lay: () => [
        I('plus', 'Add a layer', () => edLayer('add')),
        I('copy', 'Duplicate', () => edLayer('dup')),
        I('edit', 'Rename', () => svAsk('Rename', edL().n, 'Name', v => edStruct(() => (edL().n = v.slice(0, 40))))),
        I('spark', 'Layer style', edStyle),
        I('e_lay', 'Clip to the layer below', () => edLayer('clip'), { on: !!(edL() || {}).cl }),
        { sep: 1 },
        I('user', 'Cut out the person', edPerson),
        I('e_heal', 'Remove the object', () => edAct('rem')),
        I('repeat', 'Flip horizontally', () => edLayer('fh')),
        I('repeat', 'Flip vertically', () => edLayer('fv')),
        { sep: 1 },
        I('dl', 'Merge down', () => edLayer('merge')),
        I('dl', 'Merge all layers', () => edLayer('flat')),
        I('trash', 'Delete', () => edLayer('del'), { danger: 1 })
      ]
    };
  showMenu(r.left, r.bottom + 4, M[k]());
}
/* действия кнопок и клавиш */
function edAct(k, b) {
  if (k === 'undo') edUndo();
  else if (k === 'redo') edUndo(true);
  else if (k === 'z+') edZoom(1.3);
  else if (k === 'z-') edZoom(1 / 1.3);
  else if (k === 'z0') {
    ED.view = { z: 1, x: 0, y: 0 };
    edView();
    edOver();
  } else if (k === 'm') edMenu(b.dataset.m, b);
  else if (k === 'lays') $('vted').classList.toggle('lay');
  else if (k === 'full') {
    $('vtst').classList.toggle('edf');
    edAct('z0');
  } else if (k === 'col') {
    EDP.k = 'col';
    edColSet(b.dataset.c);
  } else if (k === 'palc') edColSet(b.dataset.c, true);
  else if (k === 'pal') {
    /* второе нажатие на тот же цвет закрывает палитру */
    const f = b.dataset.k;
    EDP.on = !!f && !(EDP.on && EDP.k === f);
    if (f) EDP.k = f;
    edOpts();
  } else if (k === 'palk') {
    EDP.k = b.dataset.k;
    edOpts();
  } else if (k === 'swap') {
    [ED.o.col, ED.o.col2] = [ED.o.col2, ED.o.col];
    edOpts();
    edTextLook();
  } else if (k === 'ck') {
    ED.o[b.dataset.f] = !ED.o[b.dataset.f];
    edOpts();
    edTextLook();
  } else if (k === 'src') {
    ED.src = null;
    edOpts();
    toast(tr('Tap the place to copy from'));
  } else if (k === 'all') edSel(edMaskOf(g => g.rect(0, 0, ED.w, ED.h)));
  else if (k === 'none') edSel(null);
  else if (k === 'inv') {
    const m = edMaskOf(g => g.rect(0, 0, ED.w, ED.h));
    if (ED.sel) {
      const g = edG(m);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(ED.sel, 0, 0);
    }
    edSel(m);
  } else if (k === 'cut') {
    if (edClip()) edErase();
  } else if (k === 'rem') {
    if (!ED.sel) return toast(tr('Select an area first'));
    const m = ED.sel;
    edDo((g, l) => edHeal(l, m), { all: 1 });
    edSel(null);
  } else if (k === 'tok') edTEnd();
  else if (k === 'tno') edTEnd(true);
  else if (k === 'pok') ED.ok && ED.ok();
  else if (k === 'pno') {
    if (ED.no) ED.no();
    ED.no = null;
    edPanelEnd();
  } else if (k === 'style') edStyle();
  else if (k === 'eye') {
    const l = edL(b.closest('.vtl').dataset.l);
    if (l) edStruct(() => (l.v = l.v ? 0 : 1));
  } else edLayer(k);
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#vted [data-ed],#vted [data-et],#vted .vtl');
  if (!t) return;
  if (t.dataset.et) edTool(t.dataset.et);
  else if (t.dataset.ed) edAct(t.dataset.ed, t);
  else if (t.dataset.l !== ED.cur) {
    edTEnd();
    if (!$('vtpn').hidden) edAct('pno');
    ED.cur = t.dataset.l;
    edList();
  }
});
document.addEventListener('input', e => {
  const t = e.target,
    f = t.dataset && t.dataset.eo;
  if (!t.closest || !t.closest('#vted')) return;
  if (f) {
    ED.o[f] = t.type === 'range' ? +t.value : t.value;
    if (t.type === 'range') t.nextElementSibling.textContent = t.value;
    if (f === 'kind') edOpts();
    edTextLook();
    edOver();
  } else if ('lo' in t.dataset) {
    const l = edL();
    if (l) {
      if (ED.lo0 == null) ED.lo0 = l.o;
      l.o = t.value / 100;
      edPaint();
    }
  }
});
document.addEventListener('change', e => {
  const t = e.target,
    l = edL();
  if (!l || !t.closest || !t.closest('#vtly')) return;
  if ('lo' in t.dataset) {
    l.o = ED.lo0 == null ? l.o : ED.lo0;
    ED.lo0 = null;
    edStruct(() => (l.o = t.value / 100));
  } else if ('lb' in t.dataset) edStruct(() => (l.b = t.value));
});

/* #мышь, перо и пальцы */
function edPointer() {
  const S = $('vtsg'),
    F = new Map();
  let pinch = null,
    pan = null;
  const at = e => {
    const r = $('vtcv').getBoundingClientRect();
    return [
      ((e.clientX - r.left) / r.width) * ED.w,
      ((e.clientY - r.top) / r.height) * ED.h,
      e.pointerType === 'pen' && e.pressure ? Math.max(0.1, e.pressure * 1.4) : 1
    ];
  };
  const two = () => {
    const [a, b] = [...F.values()];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  };
  S.addEventListener(
    'wheel',
    e => {
      if (e.target.closest('#vtpn')) return;
      e.preventDefault();
      edZoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
    },
    { passive: false }
  );
  S.addEventListener('pointerdown', e => {
    if (e.target.closest('#vtpn,#vttx')) return;
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    S.setPointerCapture(e.pointerId);
    F.set(e.pointerId, [e.clientX, e.clientY]);
    if (F.size === 2) {
      /* второй палец: это не рисование, а масштаб */
      if (ED.st) edStrokeEnd(null, true);
      ED.drag = null;
      pinch = two();
      return;
    }
    if (F.size > 2) return;
    if (e.button === 1 || ED.tool === 'hand' || ED.space) {
      pan = [e.clientX - ED.view.x, e.clientY - ED.view.y];
      return;
    }
    if (e.button === 2) return;
    edDown(at(e), e);
  });
  S.addEventListener('pointermove', e => {
    if (F.has(e.pointerId)) F.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && F.size === 2) {
      const n = two();
      ED.view.x += n.x - pinch.x;
      ED.view.y += n.y - pinch.y;
      edZoom(n.d / pinch.d, n.x, n.y);
      pinch = n;
      return;
    }
    if (pan) {
      ED.view.x = e.clientX - pan[0];
      ED.view.y = e.clientY - pan[1];
      edView();
      return;
    }
    const p = at(e);
    ED.hov = e.pointerType === 'touch' && !ED.st && !ED.drag ? null : p;
    if (ED.st) {
      const C = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      edStrokeTo((C.length ? C : [e]).map(at));
    } else if (ED.drag && ED.drag.move) {
      ED.drag.move(p, e);
      edPaint();
    } else edOver();
  });
  const up = e => {
    if (!F.delete(e.pointerId)) return;
    if (pinch) {
      if (!F.size) pinch = null;
      return;
    }
    if (pan) {
      pan = null;
      return;
    }
    const no = e.type === 'pointercancel',
      D = ED.drag;
    if (ED.st) edStrokeEnd(at(e), no);
    ED.drag = null;
    if (D && D.up && !no) D.up(at(e), e);
    if (e.pointerType === 'touch') ED.hov = null;
    edPaint();
  };
  S.addEventListener('pointerup', up);
  S.addEventListener('pointercancel', up);
  S.addEventListener('pointerleave', () => {
    ED.hov = null;
    edOver();
  });
  S.addEventListener('contextmenu', e => e.preventDefault());
  /* фото можно перетащить на холст */
  S.addEventListener('dragover', e => {
    e.preventDefault();
    e.stopPropagation();
  });
  S.addEventListener('drop', e => {
    e.preventDefault();
    e.stopPropagation();
    edPhotos(e.dataTransfer.files);
  });
}
/* нажатие на холст: каждый инструмент решает, что делать дальше */
function edDown(p, e) {
  const k = ED.tool,
    l = edL(),
    how = () => (e.shiftKey ? '+' : e.altKey ? '-' : '');
  if (!$('vtpn').hidden) return;
  if ($('vttx')) {
    edTextEnd();
    return;
  }
  if (/brush|erase|fill|grad|shape|heal|clone|ret|smudge|liq/.test(k)) {
    if (!l) return;
    if (!l.v) {
      toast(tr('This layer is hidden'));
      return;
    }
  }
  if (k === 'pick' || (e.altKey && k === 'brush')) {
    const pick = q => {
      const d = edG($('vtcv')).getImageData(Math.floor(q[0]), Math.floor(q[1]), 1, 1).data;
      if (d[3]) ED.o.col = '#' + [0, 1, 2].map(i => d[i].toString(16).padStart(2, '0')).join('');
      edOpts();
    };
    pick(p);
    ED.drag = { move: pick };
  } else if (k === 'brush' || k === 'erase') edStroke(p);
  else if (k === 'move') {
    if (!ED.T) edTStart();
    if (!ED.T) return;
    const mv = edTDown(p, edZ());
    if (mv) ED.drag = { move: mv };
    else edTEnd();
  } else if (k === 'text') edText(p);
  else if (k === 'fill') {
    const m = edFlood(l.c, p[0], p[1], ED.o.tol);
    if (!m) return;
    const g = edG(m);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = ED.o.col;
    g.fillRect(0, 0, ED.w, ED.h);
    edDo(q => {
      q.globalAlpha = ED.o.op / 100;
      q.drawImage(m, 0, 0);
      q.globalAlpha = 1;
    });
  } else if (k === 'wand') {
    const m = edFlood(edFlat(), p[0], p[1], ED.o.tol);
    if (m) edSel(m, how());
  } else if (k === 'grad' || k === 'shape') {
    let q = p,
      ev = e;
    ED.drag = {
      draw: g => (k === 'grad' ? edGrad(g, p, q) : edShape(g, ED.o.shape, p, q, ev.shiftKey)),
      move: (n, x) => {
        q = n;
        ev = x;
      },
      up: (n, x) => {
        if (Math.hypot(n[0] - p[0], n[1] - p[1]) < 3) return;
        edDo(g => {
          g.save();
          k === 'grad' ? edGrad(g, p, n) : edShape(g, ED.o.shape, p, n, x.shiftKey);
          g.restore();
        });
      }
    };
  } else if (k === 'rsel' || k === 'osel' || k === 'lasso') {
    const h = how(),
      P = [p];
    let q = p;
    const path = g => {
      if (k === 'lasso') P.forEach((n, i) => g[i ? 'lineTo' : 'moveTo'](n[0], n[1]));
      else if (k === 'rsel') g.rect(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]));
      else g.ellipse((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.abs(q[0] - p[0]) / 2, Math.abs(q[1] - p[1]) / 2, 0, 0, 6.2832);
    };
    ED.drag = {
      draw: (g, z) => {
        for (const [c, o] of [
          ['#fff', 0],
          ['#a020f0', 5 / z]
        ]) {
          g.strokeStyle = c;
          g.lineWidth = 1.5 / z;
          g.setLineDash([5 / z, 5 / z]);
          g.lineDashOffset = o;
          g.beginPath();
          path(g);
          g.stroke();
        }
      },
      move: n => {
        q = n;
        if (k === 'lasso') P.push(n);
      },
      up: n => {
        q = n;
        const far = k === 'lasso' ? P.length > 4 : Math.abs(n[0] - p[0]) > 2 && Math.abs(n[1] - p[1]) > 2;
        edSel(far ? edMaskOf(path) : h ? ED.sel : null, far ? h : '');
      }
    };
  } else if (k === 'heal') {
    /* сначала отмечаем пятно, лечится оно, когда отпустили */
    const c = edMk(ED.w, ED.h),
      g = edG(c),
      o = { c: '#ff4fd8', w: ED.o.size, h: 100, kind: 'pen', sym: '' };
    let q = [...p];
    edSeg(g, o, q);
    ED.drag = {
      draw: x => {
        x.globalAlpha = 0.45;
        x.drawImage(c, 0, 0);
      },
      move: n => {
        edSeg(g, o, [...q, ...n]);
        q = n;
      },
      up: () => edDo((x, y) => edHeal(y, c), { all: !ED.sel })
    };
  } else {
    if (k === 'clone' && (!ED.src || e.altKey)) {
      ED.src = p;
      edOpts();
      return;
    }
    const S = { before: edCopy(l.c), lx: p[0], ly: p[1] };
    let q = p;
    edDab(l, p[0], p[1], S);
    edPaint();
    ED.drag = {
      move: n => {
        const d = Math.hypot(n[0] - q[0], n[1] - q[1]),
          s = Math.max(1, ED.o.size * 0.12),
          c = Math.floor(d / s);
        for (let i = 1; i <= c; i++) edDab(l, q[0] + ((n[0] - q[0]) * i * s) / d, q[1] + ((n[1] - q[1]) * i * s) / d, S);
        if (c) q = [q[0] + ((n[0] - q[0]) * c * s) / d, q[1] + ((n[1] - q[1]) * c * s) / d];
      },
      up: () => edCommit(l, S.before)
    };
  }
}

/* #клавиши: те же, что в других редакторах */
function edKey(e) {
    if (!edOn()) return;
    const t = e.target;
    if (t && t.id === 'vttx') {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') edTextEnd(true);
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) edTextEnd();
      return;
    }
    if (t && t.matches && t.matches('textarea,[contenteditable=true],select,input:not([type=range]):not([type=color])')) return;
    if (!$('svq').hidden || !$('ask').hidden || !$('cp').hidden) return;
    const c = e.code,
      m = e.ctrlKey || e.metaKey,
      s = e.shiftKey;
    let f = null;
    if (m) {
      if (c === 'KeyZ') f = () => edUndo(s);
      else if (c === 'KeyY') f = () => edUndo(true);
      else if (c === 'KeyC') f = () => edClip(s);
      else if (c === 'KeyX') f = () => edAct('cut');
      else if (c === 'KeyA') f = () => edAct('all');
      else if (c === 'KeyD') f = () => edAct('none');
      else if (c === 'KeyI' && s) f = () => edAct('inv');
      else if (c === 'KeyJ') f = () => edLayer('dup');
      else if (c === 'KeyE') f = () => edLayer('merge');
      else if (c === 'KeyT') f = () => (edTool('move'), ED.T || edTStart());
      else if (c === 'KeyS') f = () => edSave('png');
      else if (c === 'KeyV') return; // вставка придёт событием paste
    } else if (!e.altKey) {
      const T = EDT.find(x => c === 'Key' + x[3]);
      if (c === 'Space') f = () => (ED.space = true);
      else if (c === 'Escape') f = () => (ED.T ? edTEnd(true) : !$('vtpn').hidden ? edAct('pno') : ED.sel ? edSel(null) : ((EDP.on = false), edOpts()));
      else if (c === 'Enter') f = () => (ED.T ? edTEnd() : ED.ok && ED.ok());
      else if (c === 'Delete' || c === 'Backspace') f = edErase;
      else if (c === 'BracketLeft' || c === 'BracketRight')
        f = () => {
          ED.o.size = Math.round(edClamp(c === 'BracketLeft' ? ED.o.size / 1.2 - 1 : ED.o.size * 1.2 + 1, 1, 300));
          edOpts();
          edOver();
        };
      else if (c === 'KeyX')
        f = () => edAct('swap');
      else if (T) f = () => edTool(T[0]);
    }
    if (!f) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    f();
}
addEventListener('keyup', e => {
  if (e.code === 'Space') ED.space = false;
});
function edPasteEv(e) {
    if (!edOn() || (e.target.matches && e.target.matches('textarea,input,[contenteditable=true]'))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const f = [...((e.clipboardData && e.clipboardData.files) || [])].filter(x => /^image\//.test(x.type));
    if (f.length) edPhotos(f);
    else if (ED.clip) edInsert(ED.clip, tr('Photo'));
}
