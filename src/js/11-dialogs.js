/* ─── Вкладки настроек, окно подтверждения, установка как приложение ─── */
/* Окно «Настройки»: вид приложения и системные разделы, фон, управление и справка. Общение — в профиле, файл 68.
   k — какой системный раздел открыть сразу ('snd', 'lang'…) */
function setTab(t, k) {
  [...$('stabs').children].forEach(x => x.classList.toggle('on', x.dataset.tab === t));
  $('pctl').hidden = t !== 'ctl';
  $('phelp').hidden = t !== 'help';
  $('pbg').hidden = t !== 'bg';
  $('psys').hidden = t !== 'sys';
  stInSet(t === 'bg' ? 'bg' : t === 'sys' ? k || '' : '');
  if (t === 'help') helpDraw();
  else if (t === 'ctl') {
    micEarDraw();
    hkDraw();
  }
  $('sbody').scrollTop = 0;
}
$('stabs').onclick = e => {
  const b = e.target.closest('button[data-tab]');
  if (b) setTab(b.dataset.tab);
};
applyLook();
/* Собственное окно подтверждения: confirm() молча не работает во встроенных рамках браузера */
let askFn = null;
let askNo = null;
function hideAnim(el) {
  if (el.hidden) return;
  el.classList.add('out');
  clearTimeout(el._ht);
  el._ht = setTimeout(
    () => {
      el.hidden = true;
      el.classList.remove('out');
    },
    matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 190
  );
}
function showAnim(el) {
  clearTimeout(el._ht);
  el.classList.remove('out');
  el.hidden = false;
}
function ask(msg, fn, ok, warn, no, chk) {
  askFn = fn;
  askNo = no || null;
  $('askck').checked = false;
  $('askc').hidden = !chk;
  $('askm').innerHTML = (warn ? ico('warn', 'wn') + ' ' : '') + esc(tr(msg));
  $('asky').textContent = tr(ok || 'Delete');
  showAnim($('ask'));
  $('asky').focus();
}
$('askn').onclick = () => {
  hideAnim($('ask'));
  askFn = null;
  const f = askNo;
  askNo = null;
  f && f();
};
$('asky').onclick = () => {
  hideAnim($('ask'));
  const f = askFn;
  askFn = null;
  askNo = null;
  f && f();
};
$('ask').onclick = e => {
  if (e.target === $('ask')) $('askn').click();
};
/* #Enter и Esc в окнах */
/* В окне «Да / Нет» Enter всегда «Да», Esc всегда «Нет», где бы ни стояло выделение (на «Нет», выбранном клавишей Tab, Enter нажмёт «Нет») */
addEventListener(
  'keydown',
  e => {
    const k = $('ask');
    if (k.hidden || k.classList.contains('out') || (e.key !== 'Enter' && e.key !== 'Escape') || e.isComposing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    $(e.key === 'Escape' || document.activeElement === $('askn') ? 'askn' : 'asky').click();
  },
  true
);
/* Самое верхнее окно на экране: { el, no — кнопка отказа, ok — главная кнопка, x — крестик }.
   Серыми (.cancel) бывают и «Поделиться», и «Удалить», поэтому отказ узнаём по надписи, а не по виду */
const NOBTN = ['Cancel', 'Back', 'Close', 'Not now', 'Skip', 'Don’t show'];
function topDlg() {
  let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  while (el && el.parentElement && el.parentElement !== document.body) el = el.parentElement;
  if (!el || el.parentElement !== document.body || el.classList.contains('out')) return null;
  const words = NOBTN.map(w => tr(w)),
    seen = b => b.getClientRects().length,
    no = [...el.querySelectorAll('.set-actions .cancel')].filter(b => seen(b) && words.includes(b.textContent.trim())).pop(),
    x = [...el.querySelectorAll('.sh button')].find(b => seen(b) && b.getAttribute('aria-label') === tr('Close'));
  return { el, no, x, ok: no && no.closest('.set-actions').querySelector('button:not(.cancel)') };
}
/* Остальные окна: Esc — «Отменить», а если её нет, крестик; Enter — главная кнопка рядом с «Отменить». Срабатывает последним, если клавишу никто не занял. Публикацию и чужой запрос музыки Enter сам не подтверждает */
addEventListener('keydown', e => {
  if ((e.key !== 'Enter' && e.key !== 'Escape') || e.defaultPrevented || e.isComposing || e.repeat) return;
  if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
  const d = topDlg(),
    t = e.target;
  if (!d) return;
  if (e.key === 'Escape') {
    const b = d.no || d.x;
    if (!b) return;
    e.preventDefault();
    b.click();
    return;
  }
  if (!d.ok || d.ok.disabled || d.ok.matches('#uplgo,#fopub,[data-mq]')) return;
  if (d.el.contains(t) && t.closest('button,a,summary,textarea,select,form,[contenteditable]')) return;
  e.preventDefault();
  d.ok.click();
});
/* Установка как приложение: Chrome присылает beforeinstallprompt; в iOS Safari такого события нет, поэтому показываем подсказку */
let dip = null;
const standalone =
  ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const showInstall = () => {
  $('appfld').hidden = standalone || !(dip || isIOS);
};
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  dip = e;
  $('inst').hidden = false;
  showInstall();
});
addEventListener('appinstalled', () => {
  dip = null;
  $('appfld').hidden = true;
});
$('inst').onclick = async () => {
  if (!dip) return;
  dip.prompt();
  await dip.userChoice;
  dip = null;
  $('inst').hidden = true;
  showInstall();
};
if (isIOS && !standalone) {
  $('ioshint').hidden = false;
  showInstall();
}
