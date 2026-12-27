/* ─── Фон приложения в мини-плеерах и в режиме машины ─── */
/* ================= #Мини-фоны ================= */
/* Мини-плеер (окошко браузера и окошко у часов в программе) показывает тот же фон, что и приложение, только маленький.
   В режиме машины отдельный холст не нужен: там сам фон приложения поднимается под кнопки (12-settings.css, html.caron) */
const MBG = { sc: null, at: 0, key: '', fly: 0, ms: 0 };
/* пауза между кадрами: на слабом компьютере кадры идут реже, рисование занимает не больше трети времени */
const mbgGap = t0 => {
  MBG.ms = MBG.ms * 0.7 + (performance.now() - t0) * 0.3;
  return Math.min(600, Math.max(66, MBG.ms * 2.5));
};
/* фон можно двигать: анимация включена, заряд не экономим */
const mbgMoves = () => cfg.vbganim !== false && !SAVER && !matchMedia('(prefers-reduced-motion: reduce)').matches;
/* нарисовать текущий фон на холсте cv. false — фона нет или кадр не изменился */
function mbgDraw(cv, w, h) {
  const v = cfg.vbg || '',
    own = v.startsWith('own') && $('vxbg').firstElementChild,
    flt = getComputedStyle($(own ? 'vxbg' : 'vxsc')).filter,
    key = [v, own ? own.dataset.u : '', flt, w, h].join();
  if (key === MBG.key && (own ? own.tagName !== 'VIDEO' || own.paused : !mbgMoves())) return false;
  const now = performance.now(),
    dt = Math.min(0.12, (now - MBG.at) / 1000) * (+cfg.vbgsp || 1);
  MBG.at = now;
  MBG.sc = MBG.sc || scMini();
  const src = own || (v.startsWith('a-') ? MBG.sc(v.slice(2), w, h, dt) : null),
    sw = src ? src.videoWidth || src.naturalWidth || src.width : 0,
    sh = src ? src.videoHeight || src.naturalHeight || src.height : 0;
  if (!sw || !sh) return false;
  MBG.key = key;
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const c = cv.getContext('2d'),
    k = Math.max(w / sw, h / sh);
  c.filter = flt && flt !== 'none' ? flt : 'none';
  c.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k);
  /* затемнение, чтобы буквы и кнопки читались */
  c.filter = 'none';
  c.fillStyle = 'rgba(8,3,18,.45)';
  c.fillRect(0, 0, w, h);
  return true;
}
/* окошко браузера: кадры идут, пока оно открыто */
function mbgPip() {
  let next = 0;
  MBG.key = '';
  const step = now => {
    if (!pipW) return;
    pipW.requestAnimationFrame(step);
    if (now < next) return;
    const t0 = performance.now();
    const cv = pipW.document.getElementById('mbg');
    if (!cv) return;
    cv.hidden = !cfg.vbg;
    mbgDraw(cv, Math.round(pipW.innerWidth * 1.5), Math.round(pipW.innerHeight * 1.5));
    next = now + mbgGap(t0);
  };
  step(performance.now());
}
/* окошко у часов — отдельное окно программы, поэтому кадры уходят туда картинками. Старая программа без flybg просто остаётся как была */
function mbgFly(on) {
  clearTimeout(MBG.fly);
  if (!on || !window.vxDesk || !vxDesk.flybg) return;
  const cv = document.createElement('canvas');
  let was = null;
  MBG.key = '';
  const step = () => {
    const t0 = performance.now();
    if (mbgDraw(cv, 580, 212)) vxDesk.flybg(cv.toDataURL('image/jpeg', 0.75));
    else if (!cfg.vbg && was !== '') vxDesk.flybg('');
    was = cfg.vbg || '';
    MBG.fly = setTimeout(step, mbgGap(t0));
  };
  step();
}
