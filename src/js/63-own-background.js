/* ─── Свои фоны: картинки, GIF и видео ─── */
/* ================= #свои фоны: сколько угодно картинок, GIF и видео с устройства ================= */
/* Файлы лежат только на этом устройстве, в хранилище blobs. Список с именами и миниатюрами — в localStorage (voxelify-bgs):
   [{id, name, kind: 'image' | 'video', t: миниатюра}]. Выбранный фон — cfg.vbg: 'own' (самый первый) или 'own-…' */
{
  const LKEY = 'voxelify-bgs',
    MAXB = 104857600, // больше 100 МБ не берём
    BIGB = 52428800, // больше 50 МБ — предупреждаем, что может лагать
    s = $('vwseg'),
    adj = $('vwadj'),
    isOwn = v => /^own(-|$)/.test(v || ''),
    keyOf = id => 'vbg' + id;
  let list = OWNL,
    cur = { id: '', url: '', kind: '' }, // файл, который сейчас открыт
    tok = 0,
    want = ''; // для какого фона выбирают файл (пусто — для нового)
  /* хранилище открывается не сразу: ждём его до 10 секунд */
  const ready = async () => {
    for (let i = 0; !db && i < 100; i++) await new Promise(r => setTimeout(r, 100));
    return !!db;
  };
  const get = async id => {
    try {
      return (await ready()) ? await req(db.transaction('blobs').objectStore('blobs').get(keyOf(id))) : null;
    } catch (e) {
      return null;
    }
  };
  /* записать файл фона; f = null — удалить */
  const put = async (id, f) => {
    const t = db.transaction('blobs', 'readwrite');
    f ? t.objectStore('blobs').put(f, keyOf(id)) : t.objectStore('blobs').delete(keyOf(id));
    await new Promise((r, n) => {
      t.oncomplete = r;
      t.onerror = t.onabort = () => n(t.error);
    });
  };
  const item = id => (list || []).find(x => x.id === id),
    save = () => libW(LKEY, (OWNL = list)),
    kindOf = f => ((f.type || '').startsWith('video') ? 'video' : 'image'),
    nameOf = f =>
      String(f.name || '')
        .replace(/\.[^.]+$/, '')
        .trim()
        .slice(0, 40) || tr('Your background');

  /* миниатюра 300×200: у видео — кадр из начала. Не вышло — '' (на плитке останется имя) */
  const shot = f =>
    new Promise(done => {
      const u = URL.createObjectURL(f),
        vid = kindOf(f) === 'video',
        m = document.createElement(vid ? 'video' : 'img');
      const end = r => {
        clearTimeout(to);
        URL.revokeObjectURL(u);
        done(r);
      };
      const to = setTimeout(() => end(''), 15000);
      const draw = () => {
        try {
          const c = document.createElement('canvas'),
            mw = m.videoWidth || m.naturalWidth,
            mh = m.videoHeight || m.naturalHeight,
            k = Math.max(300 / mw, 200 / mh);
          c.width = 300;
          c.height = 200;
          c.getContext('2d').drawImage(m, (300 - mw * k) / 2, (200 - mh * k) / 2, mw * k, mh * k);
          end(c.toDataURL('image/jpeg', 0.75));
        } catch (e) {
          end('');
        }
      };
      m.onerror = () => end('');
      if (vid) {
        m.muted = true;
        m.playsInline = true;
        m.preload = 'auto';
        m.onloadeddata = () => (m.currentTime = Math.min(0.5, (m.duration || 1) / 2));
        m.onseeked = draw;
      } else m.onload = draw;
      m.src = u;
    });

  $('vwfld').insertAdjacentHTML('beforeend', '<input type="file" id="vwownf" accept="image/*,video/*" hidden>');
  s.querySelector('button[data-v=""]').insertAdjacentHTML(
    'afterend',
    `<button id="vwadd"><i>${ico('plus')}</i><span>${esc(tr('Your background'))}</span></button>`
  );
  const F = [...adj.children]; /* яркость, скорость, неон, смена под музыку */
  /* кнопки выбранного своего фона стоят сразу под плитками */
  s.insertAdjacentHTML(
    'afterend',
    `<div class="rb wrap" id="vwownb" hidden><button class="tg" id="vwownn">${ico('edit')} ${esc(tr('Rename the background'))}</button><button class="tg" id="vwownr">${ico('image')} ${esc(tr('Replace the picture or video'))}</button></div>`
  );
  /* тема приложения: стоит над плитками, у каждой свои фоны */
  $('vwfld').insertAdjacentHTML(
    'beforebegin',
    `<div class="fld" id="vwthf"><span>${esc(tr('App theme'))}</span><div class="rb wrap" id="vwth"><button class="tg" data-th=""><i style="background-image:url(icon-192.png)"></i>Voxelify</button>${Object.keys(THEMES)
      .map(k => `<button class="tg" data-th="${k}"><i></i>${THEMES[k].n}</button>`)
      .join('')}</div></div>`
  );
  /* значки тем рисуются один раз, когда их впервые видно */
  const icons = () =>
    $('vwth')
      .querySelectorAll('button')
      .forEach(b => b.dataset.th && (b.firstChild.style.backgroundImage = `url(${thIco(b.dataset.th)})`));
  if (window.IntersectionObserver) {
    const io = new IntersectionObserver(e => {
      if (!e.some(x => x.isIntersecting)) return;
      io.disconnect();
      icons();
    });
    io.observe($('vwth'));
  } else setTimeout(icons, 1500);
  $('vwth').onclick = e => {
    const b = e.target.closest('button[data-th]');
    if (!b) return;
    vwTheme(b.dataset.th);
    persist();
    applyLook();
  };
  const inp = $('vwownf');

  /* плитки своих фонов; место им находит vwSort (файл 52) */
  const tiles = () => {
    s.querySelectorAll('.vwt.own').forEach(x => x.remove());
    (list || []).forEach((x, i) => {
      s.insertAdjacentHTML('beforeend', vwTile(x.id, x.name, 'own'));
      const d = s.lastElementChild;
      d.dataset.n = i + 1;
      if (x.t) d.firstElementChild.style.backgroundImage = `url(${x.t})`;
    });
    vwShow();
    vwSort();
  };

  /* показ на экране; видео молчит и стоит на паузе, пока окно скрыто, анимация фона выключена или включено энергосбережение */
  const show = () => {
    const el = $('vxbg');
    if (!el) return;
    let m = el.firstElementChild;
    if (!isOwn(cfg.vbg) || cur.id !== cfg.vbg || !cur.url) {
      if (m) el.textContent = '';
      el.style.filter = '';
      return;
    }
    const vid = cur.kind === 'video';
    if (!m || m.dataset.u !== cur.url) {
      el.textContent = '';
      m = document.createElement(vid ? 'video' : 'img');
      m.dataset.u = cur.url;
      m.alt = '';
      if (vid) {
        m.muted = true;
        m.loop = true;
        m.playsInline = true;
        m.setAttribute('playsinline', '');
      }
      m.src = cur.url;
      el.appendChild(m);
    }
    const br = +cfg.vbgbr || 1;
    el.style.filter = br !== 1 ? `brightness(${br})` : '';
    if (vid) {
      if (cfg.vbganim !== false && !document.hidden && !window.VXHID && !(typeof SAVER !== 'undefined' && SAVER)) {
        if (m.paused) m.play().catch(() => {});
      } else if (!m.paused) m.pause();
    }
  };
  /* открыть файл выбранного фона, прежний отпустить. Файла нет (другое устройство, удалён) — встаёт встроенный фон */
  const open = async force => {
    const id = isOwn(cfg.vbg) ? cfg.vbg : '';
    if (!list || (id === cur.id && !force)) return;
    const my = ++tok,
      old = cur.url;
    cur = { id, url: '', kind: '' };
    const b = id && item(id) ? await get(id) : null;
    if (my === tok && b) cur = { id, url: URL.createObjectURL(b), kind: kindOf(b) };
    if (old) URL.revokeObjectURL(old);
    if (my !== tok) return;
    if (id && !b) {
      /* пропал фон отдельной песни — остаётся общий, сам общий не трогаем */
      if (LKA && LKA.vbg === id && LKB.vbg !== id) cfg.vbg = LKA.vbg = LKB.vbg;
      else vwSet(vwFree());
      persist();
      applyLook();
    } else show();
  };
  /* настройки под своим фоном: тема и яркость, а под плитками ещё две кнопки */
  const ui = () => {
    const own = isOwn(cfg.vbg);
    $('vwownb').hidden = !own;
    if (own) adj.hidden = false;
    F.slice(1).forEach(x => (x.hidden = own));
    $('vwth')
      .querySelectorAll('button')
      .forEach(b => b.classList.toggle('on', b.dataset.th === thNow()));
  };
  window.vwApply = (f =>
    function () {
      const r = f.apply(this, arguments);
      open();
      show();
      ui();
      return r;
    })(window.vwApply);

  /* поставить файл: новым фоном или вместо файла фона id */
  const take = async (f, id) => {
    const it = item(id),
      nid = it ? id : 'own-' + Date.now().toString(36);
    try {
      if (!(await ready())) throw 0;
      await put(nid, f);
    } catch (e) {
      toast(tr('Not enough space on the device'));
      return;
    }
    const x = { id: nid, name: it && it.ren ? it.name : nameOf(f), ren: it && it.ren, kind: kindOf(f), t: await shot(f) };
    const th = thNow();
    list = item(nid) ? list.map(y => (y.id === nid ? x : y)) : [...list, x];
    save();
    /* фон добавили из открытой темы — он в ней и остаётся */
    if (!it && th && !thOf(nid)) cfg.vbgth = { ...cfg.vbgth, [nid]: th };
    tiles();
    cfg.vbg = nid;
    cfg.sakown = '';
    persist();
    await open(true);
    applyLook();
    hPush();
  };
  inp.onchange = () => {
    const f = inp.files[0],
      id = want;
    inp.value = '';
    if (!f) return;
    if (!/^(image|video)\//.test(f.type)) {
      toast(tr('Not an image or video'));
      return;
    }
    if (f.size > MAXB) {
      toast(tr('File is too large (max 100 MB)'));
      return;
    }
    if (f.size <= BIGB || libR('voxelify-nowarnbg', 0)) {
      take(f, id);
      return;
    }
    ask(
      trf('This background is {n} MB. Above 50 MB the app may lag. Use it anyway?', { n: Math.round(f.size / 1048576) }),
      () => {
        if ($('askck').checked) libW('voxelify-nowarnbg', 1);
        take(f, id);
      },
      'Yes, I’m sure',
      true,
      null,
      true
    );
  };
  const pick = id => {
    want = id;
    inp.click();
  };
  $('vwadd').onclick = () => pick('');
  $('vwownr').onclick = () => pick(cfg.vbg);
  $('vwownn').onclick = () => {
    const id = cfg.vbg,
      x = item(id);
    if (x)
      svAsk(
        'Rename',
        x.name,
        'Title',
        n => {
          list = list.map(y => (y.id === id ? { ...y, name: n, ren: 1 } : y));
          save();
          tiles();
          applyLook();
        },
        40
      );
  };
  /* удалить свой фон насовсем: и файл, и его место в виде отдельных песен */
  const del = async id => {
    try {
      await put(id, null);
    } catch (e) {}
    list = list.filter(x => x.id !== id);
    save();
    for (const t of tracks)
      if (t.look && t.look.vbg === id) {
        delete t.look.vbg;
        saveMeta(t);
      }
    /* удалили у отдельной песни — у неё снова общий фон */
    if (cfg.vbg === id) {
      if (sheetOpen && scope === 'track' && snap.vbg !== id) cfg.vbg = snap.vbg;
      else vwSet(vwFree());
    }
    if (cfg.vbgth) {
      cfg.vbgth = { ...cfg.vbgth };
      delete cfg.vbgth[id];
    }
    persist();
    tiles();
    applyLook();
    if (sheetOpen) hReset(); // файла больше нет, вернуть его стрелкой нельзя
    $('vwadd').focus();
  };
  s.addEventListener('click', e => {
    const x = e.target.closest('.vwt.own .vwx'),
      it = x && item(x.dataset.x);
    if (it) ask(trf('Delete the background “{name}”?', { name: it.name }), () => del(it.id));
  });
  $('vwbr').addEventListener('input', show);
  document.addEventListener('visibilitychange', show);
  setInterval(() => {
    if (cur.kind === 'video') show();
  }, 1000);
  /* первый запуск: раньше свой фон был один и без имени */
  (async () => {
    if (!list) {
      const b = await get('own');
      if (!db) return;
      list = b ? [{ id: 'own', name: nameOf(b), kind: kindOf(b), t: await shot(b) }] : [];
      save();
    }
    tiles();
    applyLook();
  })();
}
/* #обложка профиля: GIF до 300 КБ остаётся живым, остальные картинки сжимаются, как раньше */
{
  const inp = $('pfcf');
  if (inp) {
    const old = inp.onchange;
    inp.onchange = function (e) {
      const f = e.target.files[0];
      if (!f || f.type !== 'image/gif') return old.call(this, e);
      e.target.value = '';
      if (f.size > 307200) {
        toast(tr('GIF is too large (max 300 KB)'));
        return;
      }
      const r = new FileReader();
      r.onload = () => {
        prof.covimg = String(r.result);
        prof.cover = 'img';
        profSave();
        profDraw();
      };
      r.onerror = () => toast(tr('Couldn’t open this picture'));
      r.readAsDataURL(f);
    };
  }
}
/* #звонок, будильник и таймер фокуса: файлы уже выровнены по громкости */
CSN.in[1] = 0.7;
CSN.out[1] = 0.7;
CSN.end[1] = 0.7;
CSN.alarm = ['sounds/alarm.mp3', 1];
CSN.focus = ['sounds/focus.mp3', 0.65];
/* будильник звучит по кругу, пока его не выключат; если файл не загрузился, остаются прежние гудки */
almBeep = (old =>
  function () {
    let c;
    try {
      c = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return old();
    }
    almOsc = c;
    csPlay(c, 'alarm', true).catch(() => {
      if (almOsc !== c) return;
      try {
        c.close();
      } catch (e) {}
      almOsc = null;
      old();
    });
  })(almBeep);
focChime = (old =>
  function (n) {
    let c;
    try {
      c = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return old(n);
    }
    csPlay(c, 'focus')
      .then(s => {
        if (s) s.onended = () => c.close();
      })
      .catch(() => {
        try {
          c.close();
        } catch (e) {}
        old(n);
      });
  })(focChime);
