/* ─── Папки серверов, заготовки, история правок, программа для компьютера ─── */
/* #папки серверов в левой колонке: правая кнопка (или удержание) → «Добавить в папку». Помнятся на устройстве */
let SFO = [];
try {
  SFO = (JSON.parse(localStorage.getItem('vx-svf') || '[]') || []).filter(f => f && f.id && Array.isArray(f.s));
} catch (e) {
  SFO = [];
}
const sfoSave = () => {
    try {
      localStorage.setItem('vx-svf', JSON.stringify(SFO));
    } catch (e) {}
  },
  SFOC = ['#b040ff', '#ff4fd8', '#3df0ff', '#ffd36b', '#7dff9a', '#ff5f5f'];
const sfoOf = s => SFO.find(f => f.s.includes(s));
function sfoApply() {
  const R = $('svr');
  if (!R || R.hidden) return;
  for (const f of SFO) {
    const bs = f.s.map(s => R.querySelector(`.svi[data-svs="${s}"]`)).filter(Boolean);
    if (!bs.length) continue;
    const w = document.createElement('div');
    w.className = 'svfo' + (f.open ? ' open' : '');
    w.style.setProperty('--fc', f.c || SFOC[0]);
    bs[0].before(w);
    const unread = bs.some(b => b.querySelector('i')),
      on = bs.some(b => b.classList.contains('on'));
    w.insertAdjacentHTML(
      'beforeend',
      `<button class="svi svfh${on && !f.open ? ' on' : ''}" data-svf="${esc(f.id)}" title="${esc(f.n)}" aria-label="${esc(f.n)}" aria-expanded="${f.open ? 'true' : 'false'}">${
        f.open
          ? ico('folder')
          : `<span class="svfg">${bs
              .slice(0, 4)
              .map(
                b =>
                  `<span>${b.firstElementChild && b.firstElementChild.tagName !== 'I' ? b.firstElementChild.outerHTML : ''}</span>`
              )
              .join('')}</span>`
      }${unread && !f.open ? '<i></i>' : ''}</button>`
    );
    bs.forEach(b => {
      w.appendChild(b);
      b.hidden = !f.open;
    });
  }
}
/* добавить сервер в папку */
function sfoMenu(s, x, y) {
  const cur = sfoOf(s),
    items = [];
  for (const f of SFO)
    if (f !== cur)
      items.push({
        ic: 'folder',
        l: trf('Move to “{name}”', { name: f.n }),
        f: () => {
          if (cur) cur.s = cur.s.filter(q => q !== s);
          f.s.push(s);
          SFO = SFO.filter(q => q.s.length);
          sfoSave();
          svDraw();
        }
      });
  items.push({
    ic: 'plus',
    l: tr('New folder'),
    f: () =>
      svAsk(
        'New folder',
        '',
        'Name',
        n => {
          if (cur) cur.s = cur.s.filter(q => q !== s);
          SFO.push({
            id: 'f' + Date.now().toString(36),
            n: n.slice(0, 30),
            c: SFOC[SFO.length % SFOC.length],
            s: [s],
            open: true
          });
          SFO = SFO.filter(q => q.s.length);
          sfoSave();
          svDraw();
        },
        30
      )
  });
  if (cur)
    items.push({
      ic: 'x',
      l: tr('Remove from folder'),
      f: () => {
        cur.s = cur.s.filter(q => q !== s);
        SFO = SFO.filter(q => q.s.length);
        sfoSave();
        svDraw();
      }
    });
  showMenu(x, y, items);
}
function sfoFolderMenu(f, x, y) {
  showMenu(x, y, [
    {
      ic: 'edit',
      l: tr('Rename'),
      f: () =>
        svAsk(
          'Rename',
          '' + f.n,
          'Name',
          n => {
            f.n = n.slice(0, 30);
            sfoSave();
            svDraw();
          },
          30
        )
    },
    {
      ic: 'palette',
      l: tr('Color'),
      f: () => {
        f.c = SFOC[(SFOC.indexOf(f.c) + 1) % SFOC.length];
        sfoSave();
        svDraw();
      }
    },
    {
      ic: 'x',
      l: tr('Ungroup'),
      f: () => {
        SFO = SFO.filter(q => q !== f);
        sfoSave();
        svDraw();
      }
    }
  ]);
}
$('svr').addEventListener(
  'click',
  e => {
    const h = e.target.closest('[data-svf]');
    if (!h) return;
    e.stopPropagation();
    const f = SFO.find(q => q.id === h.dataset.svf);
    if (f) {
      f.open = !f.open;
      sfoSave();
      svDraw();
    }
  },
  true
);
$('svr').addEventListener(
  'contextmenu',
  e => {
    const h = e.target.closest('[data-svf]'),
      b = e.target.closest('.svi[data-svs]');
    if (!h && !b) return;
    e.preventDefault();
    e.stopPropagation();
    if (h) {
      const f = SFO.find(q => q.id === h.dataset.svf);
      if (f) sfoFolderMenu(f, e.clientX, e.clientY);
    } else sfoMenu(b.dataset.svs, e.clientX, e.clientY);
  },
  true
);

/* #заготовки при создании сервера: каналы готовы сразу */
const SVTPL = {
  '': ['No template', null],
  fr: [
    'Friends',
    [
      ['general', 't'],
      ['memes', 't'],
      ['music', 't'],
      ['Hangout', 'v'],
      ['Gaming', 'v']
    ]
  ],
  mu: [
    'Music club',
    [
      ['general', 't'],
      ['now playing', 't'],
      ['releases', 't', 1],
      ['playlists', 't'],
      ['Listening room', 'v']
    ]
  ],
  ga: [
    'Gaming',
    [
      ['general', 't'],
      ['clips', 't'],
      ['looking for group', 't'],
      ['Lobby', 'v'],
      ['Squad 1', 'v'],
      ['Squad 2', 'v']
    ]
  ],
  st: [
    'Study',
    [
      ['general', 't'],
      ['homework', 't'],
      ['resources', 't', 1],
      ['Focus room', 'v'],
      ['Quiet room', 'v']
    ]
  ]
};
let svTplK = '';
/* заготовки при создании сервера */
function svAskTpl(title) {
  if (title === 'Create a server') {
    svTplK = '';
    const a = $('svqb').querySelector('.set-actions');
    if (a)
      a.insertAdjacentHTML(
        'beforebegin',
        `<div class="svtpl">${Object.entries(SVTPL)
          .map(([k, [n]]) => `<button type="button" class="tg${k ? '' : ' on'}" data-svtpl="${k}">${esc(tr(n))}</button>`)
          .join('')}</div>`
      );
  }
}
$('svqb').addEventListener('click', e => {
  const b = e.target.closest('[data-svtpl]');
  if (!b) return;
  svTplK = b.dataset.svtpl;
  b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
});
/* какая заготовка выбрана */
function svMakeBefore() {
  const k = svTplK;
  svTplK = '';
  const before = new Set(SV.my);
  return { k, before };
}
/* каналы из заготовки */
async function svMakeTpl(k, before) {
  const s = SV.my.find(x => !before.has(x));
  const T = SVTPL[k] && SVTPL[k][1];
  if (s && T) {
    const ch = {};
    T.forEach(([nm, t, fo], i) => {
      ch[svId(6)] = { n: tr(nm).slice(0, 30), t, o: i + 1, ...(fo ? { fo: 1 } : {}) };
    });
    try {
      await svRef(s).update({ ch });
      if (SV.d[s]) SV.d[s].ch = ch;
      const c1 = Object.keys(ch)[0];
      svDraw();
      if (SV.sid === s && c1) svChan(c1);
    } catch (e) {}
  }
}

/* #история правок: прежние варианты едут с сообщением (до 10); нажмите «изменено», чтобы увидеть */
const ehAdd = (m, max) => {
  const o = String((m && m.text) || '');
  if (!o) return {};
  return { eh: [...(Array.isArray(m.eh) ? m.eh : []), { t: o.slice(0, max), at: +m.ed || +m.at || 0 }].slice(-10) };
};
function ehShow(m) {
  const L = Array.isArray(m.eh) ? m.eh : [];
  if (!L.length) return;
  const tm = t =>
    +t > 1e12
      ? new Date(+t).toLocaleString(cfg.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : '';
  $('svq').querySelector('h2').textContent = tr('Edit history');
  $('svqb').innerHTML =
    `<div class="ehl"><div class="ehi now"><small>${esc(tr('Now'))} · ${esc(tm(m.ed))}</small><p>${esc(m.text || '')}</p></div>${L.slice()
      .reverse()
      .map(x => `<div class="ehi"><small>${esc(tm(x.at))}</small><p>${esc(String(x.t || ''))}</p></div>`)
      .join('')}</div><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Close'))}</button></div>`;
  showAnim($('svq'));
}
document.addEventListener(
  'click',
  e => {
    const t = e.target.closest && e.target.closest('.ched');
    if (!t) return;
    const sv = t.closest('.svmg'),
      dm = t.closest('.chm');
    let m = null;
    if (sv)
      m =
        (SV.msgs || []).find(x => x.id === sv.dataset.m) ||
        ((typeof TH !== 'undefined' && TH && TH.msgs) || []).find(x => x.id === sv.dataset.m);
    else if (dm) m = (SOC.msgs || []).find(x => x.id === dm.dataset.mid);
    if (m && Array.isArray(m.eh) && m.eh.length) {
      e.stopPropagation();
      ehShow(m);
    }
  },
  true
);

/* #статус голосового канала: кто в канале, может написать, что там происходит («слушаем синтвейв», «рейд в 9») */
SVV.vs = '';
const svvVs = (s, c) => {
  let best = null;
  for (const u of svvIn(s, c)) {
    const x = (SV.v[s] || {})[u];
    if (x && x.vs && (!best || (+x.at || 0) > (+best.at || 0))) best = x;
  }
  return best ? String(best.vs).slice(0, 60) : '';
};
/* что происходит в голосовом канале */
function svDrawVoiceStatus() {
  try {
    if (SV.sid)
      document.querySelectorAll('#svd .svch.v[data-svv]').forEach(b => {
        const t = svvVs(SV.sid, b.dataset.svv);
        let el = b.querySelector('.vss');
        if (!t) {
          if (el) el.remove();
          return;
        }
        if (!el) {
          b.querySelector('span').insertAdjacentHTML('afterend', '<small class="vss"></small>');
          el = b.querySelector('.vss');
        }
        el.textContent = t;
      });
  } catch (e) {}
}
/* окно «Статус канала» */
function svvStatusAsk() {
  svAsk('Channel status', svvVs(SVV.sid, SVV.ch) || '', 'What’s going on here?', v => svvVsSet(v), 60);
  setTimeout(() => {
    const a = $('svqb').querySelector('.set-actions');
    if (a && SVV.vs && !$('svqb').querySelector('[data-vsx]'))
      a.insertAdjacentHTML('afterbegin', `<button class="cancel" data-vsx>${esc(tr('Clear'))}</button>`);
  }, 0);
}
$('svqb').addEventListener('click', e => {
  if (e.target.closest('[data-vsx]')) {
    vxHide('svq');
    svvVsSet('');
  }
});
function svvVsSet(v) {
  SVV.vs = String(v || '')
    .trim()
    .slice(0, 60);
  if (!SVV.ch) return;
  svvPut().catch(svErr);
  svvBar();
}

/* #программа для компьютера (Windows, Mac, Linux): значок у часов, медиаклавиши, рация в фоне, открытие файлов */
if (window.vxDesk) {
  const D = window.vxDesk;
  document.documentElement.dataset.desk = D.platform || '1';
  D.onCmd(k => {
    try {
      if (k === 'pp') $('pp').click();
      else if (k === 'next') next(false);
      else if (k === 'prev') prev();
      else if (k === 'mute') {
        if (typeof VC !== 'undefined' && VC.on) vcMute();
        else if (SVV.ch) svvAct('mute');
      } else if (k === 'deaf') {
        if (SVV.ch) svvAct('deaf');
        else if (typeof VC !== 'undefined' && VC.on) vcMute();
      } else if (k === 'pttd') {
        if (!ME.ptt) {
          ME.ptt = true;
          meApply();
        }
      } else if (k === 'pttu') {
        if (ME.ptt) {
          ME.ptt = false;
          meApply();
        }
      }
    } catch (e) {}
  });
  D.onFiles(async list => {
    try {
      const fs = list.map(x => new File([x.data], x.name, { lastModified: +x.mtime || Date.now() }));
      const got = await addFiles(fs);
      if (!got || !got.length) return;
      let i = queue.findIndex(t => t.id === got[0]);
      if (i < 0) {
        const L = shown();
        if (L.some(t => t.id === got[0])) {
          queue = L;
          i = L.findIndex(t => t.id === got[0]);
        } else {
          const tk = tracks.find(t => t.id === got[0]);
          if (tk) {
            queue = [tk];
            i = 0;
          }
        }
      }
      if (i >= 0) play(i);
    } catch (e) {}
  });
  /* пока открыто окошко у часов, программа получает ещё место, длину, громкость, маленькую обложку, цвет неона и состояние кнопок звонка */
  let last = '',
    fly = false,
    covK = '',
    covU = '';
  const covOf = md => {
    const src = (md && md.artwork && md.artwork[0] && md.artwork[0].src) || '';
    if (src === covK) return covU;
    covK = src;
    covU = '';
    if (!src) return '';
    if (/^https:/.test(src)) {
      covU = src;
      return covU;
    }
    const im = new Image();
    im.onload = () => {
      if (covK !== src) return;
      try {
        const c = document.createElement('canvas'),
          n = Math.min(im.naturalWidth, im.naturalHeight);
        c.width = c.height = 128;
        c.getContext('2d').drawImage(im, (im.naturalWidth - n) / 2, (im.naturalHeight - n) / 2, n, n, 0, 0, 128, 128);
        covU = c.toDataURL('image/jpeg', 0.82);
        tick();
      } catch (e) {}
    };
    im.src = src;
    return '';
  };
  const callOf = () => {
    try {
      if (SVV.ch) return { mute: !!ME.mute, deaf: !!ME.deaf };
      if (typeof VC !== 'undefined' && VC.on) return { mute: !!VC.mute };
    } catch (e) {}
    return null;
  };
  const tick = () => {
    const md = navigator.mediaSession && navigator.mediaSession.metadata,
      s = {
        playing: !a.paused || (typeof radioFb !== 'undefined' && radioFb && !ra.paused),
        title: md ? md.title : '',
        artist: md ? md.artist : ''
      };
    if (fly)
      Object.assign(s, {
        pos: +a.currentTime || 0,
        dur: isFinite(a.duration) ? a.duration : 0,
        vol: a.muted ? 0 : +a.volume,
        cover: covOf(md),
        acc: getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(),
        call: callOf(),
        shuf: $('sh').classList.contains('on'),
        rep: typeof repeat === 'number' ? repeat : 0,
        spd: $('spd').textContent.trim(),
        slp: $('slp').classList.contains('on')
      });
    const j = JSON.stringify(s);
    if (j !== last) {
      last = j;
      D.state(s);
    }
  };
  ['play', 'pause', 'ended', 'loadedmetadata', 'volumechange'].forEach(ev => a.addEventListener(ev, () => setTimeout(tick, 60)));
  setInterval(tick, 2000);
  setInterval(() => {
    if (fly) tick();
  }, 500);
  D.onCmd(k => {
    try {
      k = String(k);
      if (k === 'fly:1') {
        fly = true;
        last = '';
        tick();
        mbgFly(true);
      } else if (k === 'fly:0') {
        fly = false;
        mbgFly(false);
      } else if (/^seek:/.test(k)) {
        const v = +k.slice(5);
        if (isFinite(v) && isFinite(a.duration)) {
          a.currentTime = Math.max(0, Math.min(v, a.duration));
          setTimeout(tick, 60);
        }
      } else if (/^vol:/.test(k)) {
        const v = +k.slice(4),
          e = $('vl');
        if (e && isFinite(v)) {
          e.value = Math.max(0, Math.min(1, v));
          e.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } else if (k === 'mute' || k === 'deaf') setTimeout(tick, 120);
      /* весь плеер для окошка у часов: его кнопки нажимаются здесь, поэтому всё работает одинаково */
      else if (/^btn:(sh|rp|spd|eqb|qb|lyb|slp)$/.test(k)) {
        const b = $(k.slice(4));
        if (b && !b.hidden) b.click();
        setTimeout(tick, 120);
      } else if (/^sk:-?(5|10)$/.test(k)) {
        skipBy(+k.slice(3));
        setTimeout(tick, 60);
      }
    } catch (e) {}
  });
  /* окно свёрнуто или спрятано у часов (vis:0): фон останавливается. up:N — скачано процентов, up:ok — обновление готово */
  let upNo = false;
  const upShow = v => {
    let e = $('upd');
    const ok = v === 'ok';
    if (!ok && upNo) return;
    if (!e) {
      e = document.createElement('div');
      e.id = 'upd';
      e.setAttribute('role', 'status');
      e.innerHTML = `<span></span><button class="tg on" id="updgo"></button><button class="g" id="updx" aria-label="${esc(tr('Close'))}">${ico('x')}</button><i></i>`;
      updPlace(e);
      $('updgo').onclick = () => D.update && D.update();
      $('updx').onclick = () => {
        upNo = true;
        e.hidden = true;
      };
    }
    e.hidden = false;
    e.firstChild.textContent = tr(ok ? 'The update is ready' : 'Downloading the update') + (ok ? '' : ' ' + (+v || 0) + '%');
    $('updgo').hidden = !ok;
    $('updgo').textContent = tr('Restart the program');
    e.lastChild.style.width = ok ? 0 : (+v || 0) + '%';
  };
  D.onCmd(k => {
    k = String(k);
    if (k === 'vis:0' || k === 'vis:1') {
      window.VXHID = k === 'vis:0';
      if (window.scSet) scSet();
    } else if (/^up:(ok|err|\d+)$/.test(k)) {
      const v = k.slice(3);
      if (v !== 'err') upShow(v);
      else if ($('upd')) $('upd').hidden = true;
      if (window.updProg) updProg(v); // ответ под кнопкой «Обновить» в настройках
    }
  });
  let lp = '';
  setInterval(() => {
    const j = JSON.stringify({ on: !!VO.ptt, key: VO.key || '' });
    if (j !== lp) {
      lp = j;
      D.ptt(JSON.parse(j));
    }
  }, 1000);
  D.ready();
  tick();
}

/* эмодзи реакции → картинка кота Voxelify */
const RXCAT = {
  '👍': 'point-up',
  '❤️': 'love',
  '❤': 'love',
  '😂': 'laugh',
  '🔥': 'starstruck',
  '😮': 'surprised',
  '😢': 'cry',
  '🎉': 'happy',
  '👀': 'thinking',
  '🎵': 'inotes',
  '🎧': 'iheadphones',
  '💿': 'ivinyl',
  '⭐': 'istar',
  '⚡': 'ibolt',
  '👑': 'icrown',
  '🐾': 'ipaw'
};
function rxH(e) {
  const k = RXCAT[String(e)];
  return k ? `<img class="rxi" src="art/e/${k}.png" alt="${esc(String(e))}" draggable="false">` : esc(String(e));
}
