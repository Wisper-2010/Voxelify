/* ─── Беруши и звуки, которые слышите только вы ─── */
/* ================= #беруши и звуки звонка, которые слышите только вы ================= */
/* беруши: ухо, и ухо с берушей */
Object.assign(IC, {
  ear: '<path d="M7 10a5 5 0 0 1 10 0c0 2-1 3-2 4s-2 2-2 4a3 3 0 0 1-5 0"/><path d="M10 10a2 2 0 0 1 4 0"/>',
  earplug:
    '<path d="M7 10a5 5 0 0 1 10 0c0 2-1 3-2 4s-2 2-2 4a3 3 0 0 1-5 0"/><circle cx="12" cy="10" r="2" fill="currentColor"/>'
});
/* звук-подтверждение: файл владельца, если его нет, короткий писк. У берушей запасной вариант: звуки наушников */
const SFXNO = new Set();
function sfxBeep(c, k) {
  const P = {
      mic_off: [520, 390],
      mic_on: [390, 520],
      deaf_on: [440, 330, 262],
      deaf_off: [262, 330, 440],
      ear_on: [660, 495],
      ear_off: [495, 660],
      kick: [330, 220, 147],
      ban: [294, 220, 165, 110]
    }[k] || [440],
    t = c.currentTime + 0.02,
    ty = k === 'kick' || k === 'ban' ? 'triangle' : 'sine';
  P.forEach((f, i) => {
    const o = c.createOscillator(),
      g = c.createGain(),
      s = t + i * 0.11;
    o.type = ty;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.095, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.16);
    o.connect(g).connect(c.destination);
    o.start(s);
    o.stop(s + 0.18);
  });
  setTimeout(
    () => {
      try {
        c.close();
      } catch (e) {}
    },
    P.length * 110 + 400
  );
}
async function vxSfx(k) {
  let c;
  try {
    c = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return;
  }
  const L = k.startsWith('ear_') ? [k, k.replace('ear', 'deaf')] : [k];
  for (const f of L) {
    if (SFXNO.has(f)) continue;
    CSN[f] = CSN[f] || ['sounds/' + f + '.mp3', 1.35];
    try {
      const s = await csPlay(c, f);
      if (s) {
        s.onended = () => {
          try {
            c.close();
          } catch (e) {}
        };
        return;
      }
    } catch (e) {
      SFXNO.add(f);
    }
  }
  sfxBeep(c, k);
}
/* беруши глушат всех в звонке только у вас; микрофон работает. Своими выключенными элементами управляем только мы */
const EARM = new Set();
const earEls = () => {
  const L = [];
  try {
    for (const p of ME.peers.values()) L.push(p.au, p.sa);
  } catch (e) {}
  try {
    if (typeof VC !== 'undefined' && VC.els) L.push(...VC.els.values());
  } catch (e) {}
  try {
    L.push(CALL.el);
  } catch (e) {}
  try {
    for (const p of RM.peers.values()) L.push(p.va, p.sa);
  } catch (e) {}
  return L.filter(Boolean);
};
function earApply() {
  if (ME.ear) {
    for (const el of earEls())
      if (!el.muted) {
        el.muted = true;
        EARM.add(el);
      }
  } else if (EARM.size) {
    for (const el of EARM) el.muted = false;
    EARM.clear();
    try {
      meApply();
    } catch (e) {}
  }
}
const inCall = () => !!ME.mic || (typeof VC !== 'undefined' && !!VC.on) || RM.state === 'call' || (!!CALL.el && !!CALL.id);
function earUi() {
  const r = $('rmear');
  if (r) {
    const h = ico(ME.ear ? 'earplug' : 'ear') + '<span>' + esc(tr(ME.ear ? 'Take out the earplugs' : 'Earplugs')) + '</span>';
    if (r._h !== h) {
      r._h = h;
      r.innerHTML = h;
      r.title = tr(ME.ear ? 'Take out the earplugs' : 'Earplugs: you hear no one, they still hear you');
    }
    r.setAttribute('aria-pressed', !!ME.ear);
  }
  try {
    callDraw();
  } catch (e) {}
  try {
    svvBar();
  } catch (e) {}
  try {
    if ($('vcb')) vcUI();
  } catch (e) {}
}
function vxEarTap() {
  ME.ear = !ME.ear;
  earApply();
  vxSfx(ME.ear ? 'ear_on' : 'ear_off');
  earUi();
}
meApply = (f =>
  function () {
    const r = f.apply(this, arguments);
    if (ME.ear) earApply();
    return r;
  })(meApply);
$('callui').addEventListener(
  'click',
  e => {
    if (e.target.closest('#clear')) {
      e.stopPropagation();
      vxEarTap();
    }
  },
  true
);
$('togb').addEventListener(
  'click',
  e => {
    if (e.target.closest('#vcea')) {
      e.stopPropagation();
      vxEarTap();
    }
  },
  true
);
/* слежение: новые голоса тоже глушатся; микрофон и наушники щёлкают при любой смене (кнопка, клавиша, меню); после звонка беруши вынимаются */
{
  let pv = null;
  setInterval(() => {
    const on = inCall();
    if (ME.ear) {
      if (on) earApply();
      else {
        ME.ear = false;
        earApply();
        earUi();
      }
    }
    const s = {
      on,
      m: !!ME.mute,
      d: !!ME.deaf,
      mic: !!ME.mic,
      r: RM.state === 'call' ? !RM.micOn : null,
      v: typeof VC !== 'undefined' && VC.on ? !!VC.mute : null
    };
    if (pv) {
      if (pv.mic && s.mic) {
        if (s.d !== pv.d) vxSfx(s.d ? 'deaf_on' : 'deaf_off');
        else if (s.m !== pv.m) vxSfx(s.m ? 'mic_off' : 'mic_on');
      }
      if (pv.r !== null && s.r !== null && s.r !== pv.r) vxSfx(s.r ? 'mic_off' : 'mic_on');
      if (pv.v !== null && s.v !== null && s.v !== pv.v) vxSfx(s.v ? 'mic_off' : 'mic_on');
    }
    /* панель комнаты перерисовывается: новой кнопке берушей нужна надпись */
    pv = s;
    if (RM.state === 'call') {
      const r = $('rmear');
      if (r && !r._h) earUi();
    }
  }, 150);
}
/* бан всего аккаунта */
{
  let was = null;
  setInterval(() => {
    if (!window.__modReady) return;
    const b = !!myMod().ban;
    if (was === false && b) vxSfx('ban');
    was = b;
  }, 2000);
}
