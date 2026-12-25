/* ─── Неоновая стрелка, палец на экране, Ctrl+Z ─── */
/* #неоновая стрелка: форма обычного курсора, светится живым цветом неона (с радугой и эффектами) */
{
  const sg = document.querySelector('.seg[data-k="cur"]'),
    off = sg && sg.querySelector('[data-v="off"]');
  if (off && !sg.querySelector('[data-v="neon"]'))
    off.insertAdjacentHTML('afterend', `<button data-v="neon">${esc(tr('Neon arrow'))}</button>`);
  if (sg) [...sg.children].forEach(b => b.classList.toggle('on', b.dataset.v === cfg.cur));
}
let NCc = '',
  NCt = 0,
  NCs = NaN; // NCs: перелив названия, чтобы курсор переливался вместе с ним
/* живой оттенок неона для курсора */
const neonHue = now => {
  if (now - NCt > 120 || !NCc) {
    NCt = now;
    NCc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || AC;
    NCs =
      cfg.lshim === 'shim' ? parseFloat(getComputedStyle(document.querySelector('header h1')).getPropertyValue('--lsh')) : NaN;
  }
  let h;
  try {
    h = /^#/.test(NCc) ? hexHue(NCc) : hexHue(AC);
  } catch (e) {
    h = hexHue(AC);
  }
  const w =
    !cfg.cshim || rmQ.matches ? 0 : isFinite(NCs) ? NCs : hueYel(h) ? -9 - Math.sin(now / 650) * 9 : Math.sin(now / 650) * 22;
  return (h + w + 360) % 360;
};
const NCA = [
  [0, 0],
  [0, 16.2],
  [4.1, 12.4],
  [6.9, 18.8],
  [9.6, 17.6],
  [6.8, 11.4],
  [12.2, 11.4]
];
document.addEventListener(
  'pointermove',
  e => {
    const t = e.target && e.target.closest ? e.target : null;
    CU.txt = !!(
      t &&
      t.closest(
        'textarea,[contenteditable=""],[contenteditable=true],input:not([type]),input[type=text],input[type=search],input[type=email],input[type=url],input[type=password],input[type=number]'
      )
    );
  },
  { passive: true }
);
curFrame = (f =>
  function (now) {
    f(now);
    if (
      cfg.cur !== 'neon' ||
      !(curOn() && CU.seen && fineP.matches && CU.x > -100) ||
      document.documentElement.classList.contains('ptov')
    )
      return;
    const s = +cfg.csize || 1,
      x = Math.round(CU.x),
      y = Math.round(CU.y),
      h = neonHue(now),
      col = `hsl(${h} 100% 66%)`,
      h2 = (h + (h > 15 && h < 100 ? 338 : 40)) % 360,
      hi = `hsl(${h2} 100% 78%)`;
    cg.save();
    cg.lineJoin = 'round';
    cg.lineCap = 'round';
    if (CU.txt) {
      const H = 9 * s;
      cg.shadowColor = col;
      cg.shadowBlur = 10 * s;
      cg.strokeStyle = col;
      cg.lineWidth = 1.8 * s;
      cg.beginPath();
      cg.moveTo(x, y - H);
      cg.lineTo(x, y + H);
      cg.moveTo(x - 3.2 * s, y - H);
      cg.lineTo(x + 3.2 * s, y - H);
      cg.moveTo(x - 3.2 * s, y + H);
      cg.lineTo(x + 3.2 * s, y + H);
      cg.stroke();
      cg.shadowBlur = 0;
      cg.strokeStyle = '#fff';
      cg.lineWidth = 0.8 * s;
      cg.stroke();
    } else {
      const k = 1.18 * s * (CU.down ? 0.9 : 1);
      cg.translate(x, y);
      cg.scale(k, k);
      cg.beginPath();
      NCA.forEach(([a, b], i) => (i ? cg.lineTo(a, b) : cg.moveTo(a, b)));
      cg.closePath();
      const g = cg.createLinearGradient(0, 0, 10, 18);
      g.addColorStop(0, CU.hov ? `hsla(${h} 100% 60% / .55)` : 'rgba(14,6,28,.92)');
      g.addColorStop(1, CU.hov ? `hsla(${h2} 100% 55% / .4)` : 'rgba(30,10,52,.92)');
      cg.fillStyle = g;
      cg.shadowColor = col;
      cg.shadowBlur = ((CU.hov ? 16 : 11) / k) * s;
      cg.fill();
      const sg2 = cg.createLinearGradient(0, 0, 12, 19);
      sg2.addColorStop(0, col);
      sg2.addColorStop(1, hi);
      cg.strokeStyle = sg2;
      cg.lineWidth = 1.7 / 1.18;
      cg.stroke();
      cg.shadowBlur = 0;
      cg.strokeStyle = 'rgba(255,255,255,.75)';
      cg.lineWidth = 0.5;
      cg.beginPath();
      cg.moveTo(1.2, 2.6);
      cg.lineTo(1.2, 12.6);
      cg.stroke();
    }
    cg.restore();
    if (!CU.raf && (cfg.rainbow || cfg.nfx)) CU.raf = requestAnimationFrame(curFrame);
  })(curFrame);
try {
  if (!localStorage.getItem('vx-cur-neon')) {
    localStorage.setItem('vx-cur-neon', '1');
    if (!cfg.cur || cfg.cur === 'off' || cfg.cur === 'cat') {
      cfg.cur = 'neon';
      persist();
      try {
        syncSet();
      } catch (e) {}
      curApply();
      curKick();
    }
  }
} catch (e) {}

/* программа может запускаться вместе с компьютером; у старых версий такого выключателя нет, строка скрыта */
if (window.vxDesk && typeof vxDesk.login === 'function') {
  const f = document.createElement('div');
  f.className = 'fld';
  f.id = 'deskfld';
  f.innerHTML = '<span></span><div class="rb"><button id="dlogin" class="tg" aria-pressed="false"></button></div>';
  $('appfld').after(f);
  const b = $('dlogin');
  let on = false;
  const draw = () => {
    f.firstChild.textContent = tr('App');
    b.textContent = tr('Start with the computer');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  };
  vxDesk
    .login()
    .then(v => {
      on = !!v;
      draw();
    })
    .catch(() => {});
  draw();
  b.onclick = () =>
    vxDesk
      .login(!on)
      .then(v => {
        on = !!v;
        draw();
      })
      .catch(() => {});
  document.addEventListener('click', e => {
    if (e.target.closest('[data-k=lang]')) setTimeout(draw, 50);
  });
}
/* Google не пускает входить внутри программ, поэтому вход идёт в обычном браузере; старые версии оставляют всплывающее окно */
if (window.vxDesk && typeof vxDesk.google === 'function')
  gSignIn = async function () {
    const fb = await fbInit();
    if (!fb) return;
    toast(tr('Finish signing in in your browser'));
    let c = null;
    try {
      c = await vxDesk.google();
    } catch (e) {}
    if (!c || !c.idToken) return;
    try {
      sessionStorage.setItem('vx-gwant', '1');
    } catch (e) {}
    try {
      await fb.auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(c.idToken, c.accessToken || null));
    } catch (e) {
      try {
        sessionStorage.removeItem('vx-gwant');
      } catch (x) {}
      toast(tr('Google sign-in failed') + (e && e.code ? ' (' + e.code + ')' : ''));
    }
  };
/* что пришло по каналу до начала чтения, читается первым, по порядку */
{
  const _t = xfTake;
  xfTake = function (ch, ui) {
    const p = _t(ch, ui),
      h = ch.onmessage,
      q = ch._q;
    ch._q = null;
    if (q && h) for (const m of q) h(m);
    return p;
  };
}
/* #палец на показе экрана: все в голосовом канале видят, куда вы указываете */
const PTI =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M9 12V4.5a1.75 1.75 0 0 1 3.5 0V11l5 1.1a2.5 2.5 0 0 1 2 2.8l-.6 3.6A3 3 0 0 1 16 21h-3.6a4 4 0 0 1-3.1-1.5L5 14.5a1.5 1.5 0 0 1 2.3-2L9 14Z"/></svg>';
let PTON = false,
  PTT = 0;
const ptHue = u => {
  let h = 0;
  for (const c of String(u)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
const ptFig = u => [...$('svsg').children].find(f => f.dataset.wk === u + '-s');
function ptBox(v) {
  const w = v.videoWidth || 16,
    h = v.videoHeight || 9,
    c = getComputedStyle(v).objectFit === 'cover',
    k = (c ? Math.max : Math.min)(v.clientWidth / w, v.clientHeight / h);
  return { x: v.offsetLeft + (v.clientWidth - w * k) / 2, y: v.offsetTop + (v.clientHeight - h * k) / 2, w: w * k, h: h * k };
}
/* показать палец друга на экране */
function ptShow(by, u, x, y, c) {
  const f = ptFig(u),
    v = f && f.querySelector('video');
  if (!v) return;
  const b = ptBox(v),
    l = b.x + x * b.w,
    t = b.y + y * b.h;
  let e = [...f.querySelectorAll('.ptf')].find(z => z.dataset.by === by);
  if (!e) {
    e = document.createElement('span');
    e.className = 'ptf';
    e.dataset.by = by;
    e.style.setProperty('--h', ptHue(by));
    e.innerHTML = PTI + `<b>${esc(svU(by).name || '?')}</b>`;
    f.appendChild(e);
  }
  e.style.left = l + 'px';
  e.style.top = t + 'px';
  e.style.opacity = 1;
  clearTimeout(e._t);
  e._t = setTimeout(() => {
    e.style.opacity = 0;
    e._t = setTimeout(() => e.remove(), 400);
  }, 2200);
  if (c) {
    const r = document.createElement('i');
    r.className = 'ptr';
    r.style.setProperty('--h', ptHue(by));
    r.style.left = l + 'px';
    r.style.top = t + 'px';
    f.appendChild(r);
    setTimeout(() => r.remove(), 720);
  }
}
/* друг подвинул палец */
function ptMsg(p, m) {
  const x = +m.x,
    y = +m.y,
    by = String(p.id || '').replace(/^s:/, '');
  if (!SVV.ch || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
  const ov = m.u === SV.uid && ME.scr && window.vxDesk && vxDesk.point;
  let mon = false;
  try {
    mon = ME.scr.getVideoTracks()[0].getSettings().displaySurface === 'monitor';
  } catch (e) {}
  if (!(ov && mon)) ptShow(by, String(m.u || ''), x, y, !!m.c);
  if (ov) vxDesk.point({ by, name: String(svU(by).name || '?').slice(0, 40), hue: ptHue(by), x, y, c: !!m.c });
}
function ptSet(on) {
  PTON = !!on;
  const H = document.documentElement;
  if (PTON) {
    const g = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"><path d="M9 12V4.5a1.75 1.75 0 0 1 3.5 0V11l5 1.1a2.5 2.5 0 0 1 2 2.8l-.6 3.6A3 3 0 0 1 16 21h-3.6a4 4 0 0 1-3.1-1.5L5 14.5a1.5 1.5 0 0 1 2.3-2L9 14Z" fill="hsl(${ptHue(SV.uid)},100%,70%)" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    H.style.setProperty('--ptcur', `url("data:image/svg+xml,${encodeURIComponent(g)}") 14 4`);
  } else H.classList.remove('ptov');
  H.classList.toggle('ptg', PTON);
  svvBar();
}
document.addEventListener(
  'pointermove',
  e => {
    const H = document.documentElement,
      o = !!(
        e.target.closest &&
        ((PTON && e.target.closest('#svsg figure[data-wk$="-s"]')) ||
          (RC.me && e.target.closest('#svsg figure.rcf') && !e.target.closest('.rcbar')))
      );
    if (o !== H.classList.contains('ptov')) {
      H.classList.toggle('ptov', o);
      curKick();
    }
  },
  { passive: true }
);
function ptRing(u, x, y) {
  const f = ptFig(u),
    v = f && f.querySelector('video');
  if (!v) return;
  const b = ptBox(v),
    r = document.createElement('i');
  r.className = 'ptr';
  r.style.setProperty('--h', ptHue(SV.uid));
  r.style.left = b.x + x * b.w + 'px';
  r.style.top = b.y + y * b.h + 'px';
  f.appendChild(r);
  setTimeout(() => r.remove(), 720);
}
function ptXY(v, e) {
  const r = v.getBoundingClientRect(),
    k = r.width / (v.clientWidth || 1) || 1,
    b = ptBox(v);
  return { x: ((e.clientX - r.left) / k + v.offsetLeft - b.x) / b.w, y: ((e.clientY - r.top) / k + v.offsetTop - b.y) / b.h };
}
function ptAt(e, c) {
  const f = e.target.closest && e.target.closest('figure[data-wk$="-s"]'),
    v = f && f.querySelector('video');
  if (!v) return false;
  const { x, y } = ptXY(v, e);
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return true;
  const u = f.dataset.u,
    m = { t: 'pt', u, x: +x.toFixed(4), y: +y.toFixed(4), ...(c ? { c: 1 } : {}) };
  for (const p of SVV.pcs.values()) rpSend(p, m);
  PTL = { t: performance.now(), m: { t: 'pt', u, x: m.x, y: m.y } };
  if (c) ptRing(u, x, y);
  return true;
}
$('svsg').addEventListener('pointermove', e => {
  if (!PTON) return;
  const n = performance.now();
  if (n - PTT < 45) return;
  PTT = n;
  ptAt(e, 0);
});
$('svsg').addEventListener(
  'click',
  e => {
    if (PTON && !e.target.closest('button') && ptAt(e, 1)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);
/* включить или выключить палец: он виден всем на чужом экране */
function svvPoint() {
  if (PTON) {
    ptSet(false);
    return;
  }
  if (RC.me) rcStop(false);
  if ($('svst').hidden) svvStage();
  if (!$('svsg').querySelector('figure[data-wk$="-s"]')) {
    toast(tr('Nobody is sharing the screen'));
    return;
  }
  ptSet(true);
}

/* #палец, часть вторая: остаётся, пока держите на месте, убирается по Escape и уходит с последним экраном */
let PTL = null;
setInterval(() => {
  if (PTON && PTL && performance.now() - PTL.t < 20000 && document.documentElement.classList.contains('ptov'))
    for (const p of SVV.pcs.values()) rpSend(p, PTL.m);
}, 1000);
window.vxPtEsc = () => {
  if (!PTON || document.fullscreenElement) return false;
  ptSet(false);
  return true;
};

/* #Ctrl+Z возвращает удалённое: треки, альбомы, избранное, мои сообщения */
const UND = [];
/* запомнить действие, чтобы Ctrl+Z его вернул */
function undAdd(f, quiet) {
  const x = { f };
  UND.push(x);
  if (UND.length > 30) UND.shift();
  if (!quiet)
    setTimeout(() => {
      if (!UND.includes(x)) return;
      const e = $('toast');
      if (e.style.display !== 'block') toast(tr('Deleted'));
      if (e.querySelector('.undb')) return;
      const b = document.createElement('button');
      b.className = 'tg on undb';
      b.textContent = tr('Bring back');
      b.onclick = () => {
        const i = UND.indexOf(x);
        if (i >= 0) undGo(i);
      };
      e.appendChild(b);
      clearTimeout(toast.t);
      toast.t = setTimeout(() => (e.style.display = 'none'), 6000);
    }, 0);
  return x;
}
/* отменить последнее действие */
async function undGo(i) {
  const x = UND.splice(i == null ? UND.length - 1 : i, 1)[0];
  if (!x) return;
  try {
    await x.f();
    toast(tr('Brought back'));
  } catch (e) {
    toast(tr('Not allowed.'));
  }
}
const undDrop = x => {
  const i = UND.indexOf(x);
  if (i >= 0) UND.splice(i, 1);
};
addEventListener(
  'keydown',
  e => {
    if (
      !(e.ctrlKey || e.metaKey) ||
      e.shiftKey ||
      e.altKey ||
      e.code !== 'KeyZ' ||
      e.defaultPrevented ||
      !UND.length ||
      sheetOpen
    )
      return;
    const t = e.target;
    if (t && t.closest) {
      if (t.closest('[contenteditable]')) return;
      const q = t.closest('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea');
      if (q && q.value) return;
    }
    e.preventDefault();
    undGo();
  },
  true
);
delTrack = (f =>
  async function (id) {
    let m = null,
      b = null;
    try {
      m = { ...(await getMetaById(id)) };
      b = await getBlob(id);
    } catch (e) {}
    const fav = favs.has(id),
      pl = pls.map(p => [p.id, p.ids.indexOf(id)]).filter(x => x[1] >= 0);
    const r = await f.apply(this, arguments);
    if (m && m.id != null && b)
      undAdd(async () => {
        if (!db) mem.push({ meta: m, blob: b });
        else {
          const t = db.transaction(['meta', 'blobs'], 'readwrite');
          t.objectStore('meta').put(m);
          t.objectStore('blobs').put(b, id);
          await new Promise((y, n) => {
            t.oncomplete = y;
            t.onerror = t.onabort = n;
          });
        }
        if (LIB.key) {
          const d = libDel();
          delete d[libFk(fpOf(m))];
          libW('voxelify-libx:' + LIB.key, d);
        }
        if (fav) {
          favs.add(id);
          saveFav();
        }
        await refresh();
        let ch = false;
        for (const [p0, i] of pl) {
          const p = plById(p0);
          if (p && !p.ids.includes(id)) {
            p.ids.splice(i, 0, id);
            ch = true;
          }
        }
        if (ch) {
          savePl();
          draw();
        }
        if (LIB.key) libPush(true);
      });
    return r;
  })(delTrack);
plRemove = (f =>
  function (pid, tid) {
    const p = plById(pid),
      i = p ? p.ids.indexOf(tid) : -1,
      r = f.apply(this, arguments);
    if (i >= 0)
      undAdd(() => {
        const q = plById(pid);
        if (!q) throw 0;
        if (!q.ids.includes(tid)) {
          q.ids.splice(i, 0, tid);
          savePl();
        }
        draw();
      });
    return r;
  })(plRemove);
function plUndo(i, p, open) {
  if (i < 0 || !p) return;
  undAdd(() => {
    if (!plById(p.id)) pls.splice(Math.min(i, pls.length), 0, p);
    savePl();
    if (open) plOpen = p.id;
    draw();
    plSelFill();
  });
}
toggleFav = (f =>
  function (id) {
    const was = favs.has(id),
      r = f.apply(this, arguments);
    if (was && !favs.has(id))
      undAdd(() => {
        favs.add(id);
        saveFav();
        draw();
      }, true);
    return r;
  })(toggleFav);
const undDoc = async r => {
  try {
    const s = await r.get({ source: 'cache' });
    if (s.exists) return s.data();
  } catch (e) {}
  try {
    const s = await r.get();
    return s.exists ? s.data() : null;
  } catch (e) {
    return null;
  }
};
/* удалить сообщение на сервере */
async function svMsgDel(id) {
  const r = svMsgRef(id),
    d = await undDoc(r);
  await r.delete();
  if (!d || d.from !== SV.uid) return;
  const o = {};
  for (const k of ['from', 'at', 'text', 'img', 'stk', 're', 'men', 'all', 'file', 'voice', 'dur', 'rm', 'sil', 'sk', 'gif'])
    if (k in d) o[k] = d[k];
  undAdd(() => r.set(o));
}
