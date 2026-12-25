/* ─── Свой фон: картинка, GIF или видео ─── */
/* ================= #свой фон: картинка, GIF или видео с устройства ================= */
/* файл хранится только на этом устройстве (до 40 МБ). Выбор запоминается в cfg.vbgo: при запуске старая проверка фонов сбрасывает незнакомое имя */
{
  const KEY = 'vbgown',
    s = $('vwseg'),
    adj = $('vwadj');
  let url = '',
    kind = '';
  if (s && adj && !$('vwownt')) {
    /* хранилище открывается не сразу: ждём его до 10 секунд */
    const get = async () => {
      for (let i = 0; !db && i < 100; i++) await new Promise(r => setTimeout(r, 100));
      try {
        return db ? await req(db.transaction('blobs').objectStore('blobs').get(KEY)) : null;
      } catch (e) {
        return null;
      }
    };
    const put = async f => {
      const t = db.transaction('blobs', 'readwrite');
      f ? t.objectStore('blobs').put(f, KEY) : t.objectStore('blobs').delete(KEY);
      await new Promise((r, n) => {
        t.oncomplete = r;
        t.onerror = t.onabort = () => n(t.error);
      });
    };
    /* плитка в выборе фонов, сразу после «без фона» */
    (s.querySelector('button[data-v=""]') || s.firstChild).insertAdjacentHTML(
      'afterend',
      `<button data-v="own" id="vwownt"><span>${esc(tr('Your background'))}</span></button>`
    );
    $('vwfld').insertAdjacentHTML('beforeend', '<input type="file" id="vwownf" accept="image/*,video/*" hidden>');
    const F = [...adj.children]; /* яркость, скорость, неон, смена под музыку */
    adj.insertAdjacentHTML(
      'afterbegin',
      `<div class="rb" id="vwownb" hidden><button class="tg" id="vwownr">${esc(tr('Another file'))}</button><button class="tg" id="vwownd">${esc(tr('Delete'))}</button></div>`
    );
    const tile = $('vwownt'),
      inp = $('vwownf');
    /* миниатюра: картинка как есть, у видео первый кадр */
    const thumb = () => {
      tile.style.backgroundImage = '';
      tile.querySelector('i')?.remove();
      if (!url) {
        tile.insertAdjacentHTML('afterbegin', '<i>' + ico('plus') + '</i>');
        return;
      }
      if (kind !== 'video') {
        tile.style.backgroundImage = `url("${url}")`;
        return;
      }
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.onloadeddata = () => {
        v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
      };
      v.onseeked = () => {
        try {
          const c = document.createElement('canvas');
          c.width = 150;
          c.height = 100;
          const k = Math.max(150 / v.videoWidth, 100 / v.videoHeight),
            w = v.videoWidth * k,
            h = v.videoHeight * k;
          c.getContext('2d').drawImage(v, (150 - w) / 2, (100 - h) / 2, w, h);
          tile.style.backgroundImage = `url(${c.toDataURL('image/jpeg', 0.8)})`;
        } catch (e) {}
        v.removeAttribute('src');
        v.load();
      };
      v.src = url;
    };
    /* показ на экране; видео молчит и стоит на паузе, пока окно скрыто, анимация фона выключена или включено энергосбережение */
    const show = () => {
      const el = $('vxbg');
      if (!el) return;
      const on = cfg.vbg === 'own' && !!url;
      let m = el.firstElementChild;
      if (!on) {
        if (m) el.textContent = '';
        el.style.filter = '';
        return;
      }
      if (!m || m.dataset.u !== url) {
        el.textContent = '';
        m = document.createElement(kind === 'video' ? 'video' : 'img');
        m.dataset.u = url;
        m.alt = '';
        if (kind === 'video') {
          m.muted = true;
          m.loop = true;
          m.playsInline = true;
          m.setAttribute('playsinline', '');
        }
        m.src = url;
        el.appendChild(m);
      }
      const br = +cfg.vbgbr || 1;
      el.style.filter = br !== 1 ? `brightness(${br})` : '';
      if (kind === 'video') {
        if (cfg.vbganim !== false && !document.hidden && !window.VXHID && !(typeof SAVER !== 'undefined' && SAVER)) {
          if (m.paused) m.play().catch(() => {});
        } else if (!m.paused) m.pause();
      }
    };
    /* настройки под своим фоном: только яркость и две кнопки */
    const ui = () => {
      const own = cfg.vbg === 'own';
      $('vwownb').hidden = !own;
      if (own) adj.hidden = false;
      F.slice(1).forEach(x => (x.hidden = own));
    };
    const load = async () => {
      const b = await get();
      if (url) URL.revokeObjectURL(url);
      url = b ? URL.createObjectURL(b) : '';
      kind = b && (b.type || '').startsWith('video') ? 'video' : 'image';
      thumb();
      if (!url && (cfg.vbg === 'own' || cfg.vbgo)) {
        cfg.vbgo = false;
        if (cfg.vbg === 'own') cfg.vbg = 'a-city';
        persist();
      }
      applyLook();
    };
    window.vwApply = (f =>
      function () {
        if (cfg.vbgo && !cfg.vbg) cfg.vbg = 'own';
        const r = f.apply(this, arguments);
        const o = cfg.vbg === 'own';
        if (!!cfg.vbgo !== o) {
          cfg.vbgo = o;
          persist();
        }
        show();
        ui();
        return r;
      })(window.vwApply);
    const pick = () => inp.click();
    /* пока файла нет, плитка открывает выбор файла и фон не меняется */
    s.addEventListener(
      'click',
      e => {
        if (e.target.closest('#vwownt') && !url) {
          e.stopImmediatePropagation();
          pick();
        }
      },
      true
    );
    inp.onchange = async () => {
      const f = inp.files[0];
      inp.value = '';
      if (!f) return;
      if (!/^(image|video)\//.test(f.type)) {
        toast(tr('Not an image or video'));
        return;
      }
      if (f.size > 41943040) {
        toast(tr('File is too large (max 40 MB)'));
        return;
      }
      try {
        await put(f);
      } catch (e) {
        toast(tr('Not enough space on the device'));
        return;
      }
      cfg.vbg = 'own';
      cfg.vbgo = true;
      persist();
      await load();
    };
    $('vwownr').onclick = pick;
    $('vwownd').onclick = async () => {
      try {
        await put(null);
      } catch (e) {}
      cfg.vbg = 'a-city';
      cfg.vbgo = false;
      persist();
      await load();
    };
    $('vwbr').addEventListener('input', show);
    document.addEventListener('visibilitychange', show);
    setInterval(() => {
      if (cfg.vbg === 'own' && kind === 'video') show();
    }, 1000);
    thumb();
    load();
  }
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
CSN.in[1] = 0.5;
CSN.out[1] = 0.5;
CSN.end[1] = 0.5;
CSN.alarm = ['sounds/alarm.mp3', 1];
CSN.focus = ['sounds/focus.mp3', 0.5];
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
