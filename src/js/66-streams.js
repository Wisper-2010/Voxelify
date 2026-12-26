/* ─── Стрим по кнопке ─── */
/* ================= #стрим по кнопке: чужую трансляцию видно размытой и не слышно, пока не нажать «Смотреть стрим» ================= */
/* STW: кого из собеседников вы смотрите (id соединения). Стрим закончился: в следующий раз снова по кнопке */
const STW = new Set();
const stOff = p => !!p && !!(p.st && p.st.s) && !STW.has(p.id);
const stBtn = (p, k) =>
  `<div class="stwo"><button class="stwb" type="button" data-stw="${esc(p ? p.id : '')}" data-k="${esc(k)}">${esc(tr('Watch the stream'))}</button></div>`;
const stX = (p, k) =>
  `<button class="stwx" type="button" data-stx="${esc(p.id)}" data-k="${esc(k)}">${esc(tr('Stop watching'))}</button>`;
/* плитка-фигура (голосовой канал, «слушаем вместе»): размыть или показать */
function stFig(f, p, k) {
  f.classList.add('scr');
  const off = !p || stOff(p),
    o = f.querySelector(':scope>.stwo'),
    x = f.querySelector(':scope>.stwx');
  f.classList.toggle('stoff', off);
  if (off) {
    if (x) x.remove();
    if (!o) f.insertAdjacentHTML('beforeend', stBtn(p, k));
  } else {
    if (o) o.remove();
    if (!x && p) f.insertAdjacentHTML('beforeend', stX(p, k));
  }
}
function stDeco() {
  /* звук стрима играет, только когда смотрите */
  for (const p of ME.peers.values()) {
    if (p.st && !p.st.s) STW.delete(p.id);
    if (p.sa && stOff(p) && !p.sa.muted) p.sa.muted = true;
  }
  /* голосовой канал сервера */
  const G = $('svsg');
  if (G && typeof SVV !== 'undefined')
    for (const f of G.children) {
      const k = f.dataset.k || '';
      if (!k.endsWith('-s')) continue;
      const u = k.slice(0, -2);
      if (u === SV.uid) {
        f.classList.add('scr');
        continue;
      }
      stFig(f, SVV.pcs.get(u), k);
    }
  /* «слушаем вместе» */
  const V = $('vcg');
  if (V && V._k) {
    const K = V._k.split(',');
    [...V.children].forEach((f, i) => {
      const k = K[i] || '';
      if (!k.endsWith('-s')) return;
      f.classList.add('scr');
      if (k === 'me-s') return;
      stFig(f, VC.pcs.get(k.slice(0, -2)), k);
    });
  }
  /* личный звонок: кнопка поверх видео собеседника */
  const C = $('clvids'),
    v = C && C.querySelector('.clv.rs'),
    p = CALL.p;
  let b = $('clstw');
  if (!v || !p) {
    if (b) b.remove();
  } else {
    const off = stOff(p);
    v.classList.toggle('stoff', off);
    if (!b) {
      C.insertAdjacentHTML('beforeend', '<div id="clstw"></div>');
      b = $('clstw');
    }
    const h = off
      ? `<button class="stwb" type="button" data-stw="${esc(p.id)}">${esc(tr('Watch the stream'))}</button>`
      : `<button class="stwb" type="button" data-stx="${esc(p.id)}">${esc(tr('Stop watching'))}</button>`;
    if (b._h !== h) {
      b._h = h;
      b.innerHTML = h;
    }
    b.classList.toggle('on', !off);
    if (v.classList.contains('big')) {
      Object.assign(b.style, { left: '0', top: '0', width: '100%', height: '100%' });
    } else
      Object.assign(b.style, {
        left: v.offsetLeft + 'px',
        top: v.offsetTop + 'px',
        width: v.offsetWidth + 'px',
        height: v.offsetHeight + 'px'
      });
  }
}
/* смотреть: звук включается, в голосовом канале стрим становится крупным */
function stWatch(id, k, on) {
  if (on) STW.add(id);
  else STW.delete(id);
  try {
    meApply();
  } catch (e) {}
  if (k && $('svsg') && typeof SVV !== 'undefined') {
    SVV.focus = on ? k : SVV.focus === k ? '' : SVV.focus;
    try {
      svFocus();
    } catch (e) {}
  }
  stDeco();
}
document.addEventListener(
  'click',
  e => {
    const w = e.target.closest && e.target.closest('[data-stw],[data-stx]');
    if (!w) return;
    e.stopPropagation();
    e.preventDefault();
    if (w.dataset.stw !== undefined) {
      if (w.dataset.stw) stWatch(w.dataset.stw, w.dataset.k || '', true);
    } else stWatch(w.dataset.stx, w.dataset.k || '', false);
  },
  true
);
meApply = (f =>
  function () {
    const r = f.apply(this, arguments);
    for (const p of ME.peers.values()) if (p.sa && stOff(p)) p.sa.muted = true;
    return r;
  })(meApply);
callDraw = (f =>
  function () {
    const r = f.apply(this, arguments);
    try {
      stDeco();
    } catch (e) {}
    return r;
  })(callDraw);
vcUI = (f =>
  function () {
    const r = f.apply(this, arguments);
    try {
      stDeco();
    } catch (e) {}
    return r;
  })(vcUI);
setInterval(() => {
  try {
    stDeco();
  } catch (e) {}
}, 400);
