// Мини-плеер у часов: те же кнопки, что и внизу Voxelify. С программой говорит только через window.vxFly.
const $ = id => document.getElementById(id), F = window.vxFly;
const ru = /^ru/.test(new URLSearchParams(location.search).get('l') || '');
const T = (r, e) => ru ? r : e;
const PLAY = 'M7 4l13 8-13 8z', PAUSE = 'M6 4h4v16H6zM14 4h4v16h-4z';
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fill = i => { const mx = +i.max || 1; i.style.setProperty('--p', Math.max(0, Math.min(100, (+i.value - +i.min) / (mx - +i.min) * 100)) + '%'); };
const TIPS = { cov: ['Открыть Voxelify', 'Open Voxelify'], sh: ['Перемешать', 'Shuffle'], rw: ['Назад на 10 секунд', 'Back 10 seconds'], prev: ['Назад', 'Previous'], next: ['Вперёд', 'Next'], ff: ['Вперёд на 10 секунд', 'Forward 10 seconds'],
  rp: ['Повтор', 'Repeat'], vic: ['Без звука', 'Mute'], spd: ['Скорость', 'Speed'], eqb: ['Звук', 'Sound'], qb: ['Очередь', 'Queue'], lyb: ['Текст песни', 'Lyrics'], slp: ['Таймер сна', 'Sleep timer'],
  mic: ['Микрофон', 'Microphone'], deaf: ['Звук в звонке', 'Sound in the call'] };
for (const k in TIPS) $(k).title = T(...TIPS[k]);
let dragging = false, volDrag = false, cov = '', lastVol = 1;

F.onState(s => {
  const has = !!s.title;
  $('card').classList.toggle('idle', !has);
  $('ti').textContent = has ? s.title : T('Ничего не играет', 'Nothing playing');
  $('ar').textContent = has ? (s.artist || '') : T('Выберите трек в Voxelify', 'Pick a track in Voxelify');
  $('ppi').setAttribute('d', s.playing ? PAUSE : PLAY); $('pp').title = s.playing ? T('Пауза', 'Pause') : T('Играть', 'Play');
  if (s.acc) document.documentElement.style.setProperty('--acc', s.acc);
  if ((s.cover || '') !== cov) {
    cov = s.cover || '';
    const v = cov ? `url("${cov.replace(/"/g, '%22')}")` : '';
    $('cov').style.backgroundImage = v; document.documentElement.style.setProperty('--bgimg', v || 'none');
  }
  const d = +s.dur || 0;
  if (!dragging) { $('seek').max = d > 0 ? d : 1; $('seek').value = Math.min(+s.pos || 0, d || 0); fill($('seek')); $('cur').textContent = fmt(s.pos); }
  $('dur').textContent = d > 0 && isFinite(d) ? fmt(d) : '–:––';
  if (!volDrag && s.vol != null) { $('vol').value = s.vol; fill($('vol')); if (s.vol > 0) lastVol = s.vol; }
  $('sh').classList.toggle('on', !!s.shuf);
  $('rp').classList.toggle('on', !!s.rep); $('rp1').hidden = s.rep !== 2;
  $('spd').textContent = s.spd || '1×'; $('spd').classList.toggle('on', !!s.spd && s.spd !== '1×');
  $('slp').classList.toggle('on', !!s.slp);
  const c = s.call;
  $('call').hidden = !c;
  if (c) { $('mic').classList.toggle('on', !!c.mute); $('deaf').classList.toggle('on', !!c.deaf); $('deaf').hidden = c.deaf == null; }
});

// фон приложения: кадры приходят картинками и рисуются на холсте, поэтому не мигают
let bgT = 0;
F.onBg(u => {
  const n = ++bgT;
  if (!u) { $('bg').hidden = true; return; }
  const im = new Image();
  im.onload = () => { if (n < bgT - 3) return; $('bg').getContext('2d').drawImage(im, 0, 0, 580, 212); $('bg').hidden = false; };
  im.src = u;
});

const on = (id, k) => { $(id).onclick = () => F.cmd(k); };
on('pp', 'pp'); on('prev', 'prev'); on('next', 'next'); on('mic', 'mute'); on('deaf', 'deaf');
on('rw', 'sk:-10'); on('ff', 'sk:10');
for (const id of ['sh', 'rp', 'spd', 'eqb', 'qb', 'lyb', 'slp']) on(id, 'btn:' + id);
$('cov').onclick = () => F.open(); // обложка открывает само окно
const seek = $('seek');
seek.oninput = () => { dragging = true; fill(seek); $('cur').textContent = fmt(seek.value); };
seek.onchange = () => { F.cmd('seek:' + (+seek.value).toFixed(1)); setTimeout(() => { dragging = false; }, 400); };
const vol = $('vol');
vol.oninput = () => { volDrag = true; fill(vol); F.cmd('vol:' + (+vol.value).toFixed(2)); };
vol.onchange = () => { setTimeout(() => { volDrag = false; }, 400); };
$('vic').onclick = () => { const v = +vol.value > 0 ? 0 : (lastVol || 1); vol.value = v; fill(vol); F.cmd('vol:' + v.toFixed(2)); };
addEventListener('wheel', e => { const v = Math.max(0, Math.min(1, +vol.value - Math.sign(e.deltaY) * .05)); vol.value = v; fill(vol); F.cmd('vol:' + v.toFixed(2)); }, { passive: true });
addEventListener('keydown', e => {
  if (e.key === 'Escape') F.hide();
  else if (e.key === ' ' && e.target.tagName !== 'INPUT') { e.preventDefault(); F.cmd('pp'); }
  else if (e.key === 'ArrowRight' && e.target.tagName !== 'INPUT') F.cmd('sk:10');
  else if (e.key === 'ArrowLeft' && e.target.tagName !== 'INPUT') F.cmd('sk:-10');
});
