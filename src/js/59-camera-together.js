/* ─── Камера, картинка в картинке, «Вместе»: YouTube, доска, угадай песню ─── */

/* #камера в звонках: качество и фон — размытие или нарисованная неоновая сцена вместо комнаты. Человек вырезается на устройстве (MediaPipe, грузится только при выборе фона); в звонок идёт уже готовая картинка */
const CAMQ = { '360': [640, 360], '720': [1280, 720], '1080': [1920, 1080] };
const CAMBG = [
  ['', 'No background'],
  ['blur', 'Blur'],
  ['synth', 'Synthwave'],
  ['stars', 'Starry night'],
  ['neon', 'Neon glow']
];
let CFX = null,
  SEGP = null;
const MPV = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
function segLoad() {
  if (!SEGP)
    SEGP = (async () => {
      const v = await import(MPV + '/vision_bundle.mjs'),
        fs = await v.FilesetResolver.forVisionTasks(MPV + '/wasm');
      const o = d => ({
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
          delegate: d
        },
        runningMode: 'VIDEO',
        outputCategoryMask: false,
        outputConfidenceMasks: true
      });
      try {
        return await v.ImageSegmenter.createFromOptions(fs, o('GPU'));
      } catch (e) {
        return await v.ImageSegmenter.createFromOptions(fs, o('CPU'));
      }
    })().catch(e => {
      SEGP = null;
      throw e;
    });
  return SEGP;
}
/* нарисованные сцены, сделанные один раз под размер камеры */
function camBgDraw(k, W, H) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  let sd = 11;
  const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  if (k === 'synth') {
    let gr = g.createLinearGradient(0, 0, 0, H * 0.62);
    gr.addColorStop(0, '#090322');
    gr.addColorStop(0.7, '#3a1466');
    gr.addColorStop(1, '#ff3d8b');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H * 0.62);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + rn() * 0.6})`;
      g.fillRect(rn() * W, rn() * H * 0.45, 1.5, 1.5);
    }
    g.fillStyle = '#1d0a3e';
    g.beginPath();
    g.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += W / 12) g.lineTo(x, H * (0.5 + rn() * 0.1));
    g.lineTo(W, H * 0.62);
    g.fill();
    g.fillStyle = '#0c0420';
    g.fillRect(0, H * 0.62, W, H * 0.38);
    g.strokeStyle = '#ff4fd8';
    g.lineWidth = 2;
    g.shadowColor = '#ff4fd8';
    g.shadowBlur = 10;
    for (let i = 1; i < 12; i++) {
      const y = H * 0.62 + Math.pow(i / 11, 2) * H * 0.38;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    for (let i = -12; i <= 12; i++) {
      g.beginPath();
      g.moveTo(W / 2 + i * W * 0.03, H * 0.62);
      g.lineTo(W / 2 + i * W * 0.16, H);
      g.stroke();
    }
  } else if (k === 'stars') {
    let gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#04021a');
    gr.addColorStop(1, '#241050');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      const r = rn() * 1.6 + 0.3;
      g.fillStyle = `rgba(255,255,255,${0.25 + rn() * 0.7})`;
      g.beginPath();
      g.arc(rn() * W, rn() * H, r, 0, 7);
      g.fill();
    }
    const mx = W * 0.82,
      my = H * 0.2,
      mr = H * 0.08;
    g.fillStyle = 'rgba(207,216,255,.12)';
    g.beginPath();
    g.arc(mx, my, mr * 2.4, 0, 7);
    g.fill();
    g.fillStyle = '#e8ecff';
    g.beginPath();
    g.arc(mx, my, mr, 0, 7);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(mx + mr * 0.45, my - mr * 0.3, mr * 0.9, 0, 7);
    g.fill();
    g.globalCompositeOperation = 'source-over';
  } else {
    g.fillStyle = '#0d0420';
    g.fillRect(0, 0, W, H);
    for (const [x, y, r, col] of [
      [0.2, 0.3, 0.55, 'rgba(176,64,255,.55)'],
      [0.85, 0.75, 0.5, 'rgba(61,240,255,.35)'],
      [0.6, 0.1, 0.35, 'rgba(255,79,216,.35)']
    ]) {
      const gr = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r);
      gr.addColorStop(0, col);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    }
  }
  return c;
}
function camFxStop() {
  if (!CFX) return;
  CFX.on = false;
  try {
    CFX.raw.getTracks().forEach(t => t.stop());
  } catch (e) {}
  CFX = null;
}
/* фон камеры: размытие или нарисованная сцена */
async function camFx(raw, kind) {
  const seg = await segLoad(),
    v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.srcObject = raw;
  await v.play();
  const W = v.videoWidth || 1280,
    H = v.videoHeight || 720,
    mk = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    };
  const out = mk(W, H),
    o = out.getContext('2d'),
    sw = 256,
    sh = Math.max(1, Math.round((256 * H) / W)),
    sm = mk(sw, sh),
    s = sm.getContext('2d', { willReadFrequently: true }),
    mc = mk(sw, sh),
    m = mc.getContext('2d'),
    md = m.createImageData(sw, sh),
    pc = mk(W, H),
    p = pc.getContext('2d');
  md.data.fill(255);
  const bg = kind === 'blur' ? null : camBgDraw(kind, W, H),
    st = { on: true, raw };
  let last = 0;
  const tick = () => {
    if (!st.on) return;
    try {
      s.drawImage(v, 0, 0, sw, sh);
      let ts = performance.now();
      if (ts <= last) ts = last + 1;
      last = ts;
      const r = seg.segmentForVideo(sm, ts),
        cm = r.confidenceMasks,
        a = cm[cm.length - 1].getAsFloat32Array();
      for (let i = 0; i < a.length; i++) md.data[i * 4 + 3] = a[i] < 0.3 ? 0 : a[i] > 0.7 ? 255 : (a[i] - 0.3) * 637;
      if (r.close) r.close();
      m.putImageData(md, 0, 0);
      p.globalCompositeOperation = 'copy';
      p.filter = 'blur(3px)';
      p.drawImage(mc, 0, 0, W, H);
      p.filter = 'none';
      p.globalCompositeOperation = 'source-in';
      p.drawImage(v, 0, 0, W, H);
      if (bg) o.drawImage(bg, 0, 0);
      else {
        o.filter = 'blur(16px)';
        o.drawImage(v, -20, -20, W + 40, H + 40);
        o.filter = 'none';
      }
      o.drawImage(pc, 0, 0);
    } catch (e) {}
    setTimeout(tick, 33);
  };
  tick();
  CFX = st;
  return out.captureStream(30);
}
meCam = (f =>
  async function (on) {
    if (!on) camFxStop();
    const r = await f.apply(this, arguments);
    if (on && r !== false && ME.cam) {
      const t = ME.cam.getVideoTracks()[0],
        q = CAMQ[VO.cq || '720'] || CAMQ['720'];
      try {
        await t.applyConstraints({ width: { ideal: q[0] }, height: { ideal: q[1] }, frameRate: { ideal: 30 } });
      } catch (e) {}
      if (VO.bg) {
        const raw = ME.cam;
        try {
          ME.cam = await camFx(raw, VO.bg);
          mePush();
        } catch (e) {
          camFxStop();
          ME.cam = raw;
          raw.getTracks().forEach(x => {
            if (x.readyState !== 'live') ME.cam = null;
          });
          toast(tr('The background could not be turned on'));
          mePush();
        }
      }
    }
    return r;
  })(meCam);
voDraw = (f =>
  async function () {
    const r = await f.apply(this, arguments);
    const l = $('vomc') && $('vomc').closest('label');
    if (l && !$('vocq'))
      l.insertAdjacentHTML(
        'afterend',
        `<label class="fld"><span>${esc(tr('Camera quality'))}</span><select id="vocq" class="num txt">${Object.keys(CAMQ)
          .map(k => `<option value="${k}"${(VO.cq || '720') === k ? ' selected' : ''}>${k}p</option>`)
          .join(
            ''
          )}</select></label><label class="fld"><span>${esc(tr('Camera background'))}</span><select id="vobg" class="num txt">${CAMBG.map(([k, n]) => `<option value="${k}"${(VO.bg || '') === k ? ' selected' : ''}>${esc(tr(n))}</option>`).join('')}</select></label>`
      );
    return r;
  })(voDraw);
$('vodb').addEventListener('change', async e => {
  const t = e.target;
  if (t.id !== 'vocq' && t.id !== 'vobg') return;
  VO[t.id === 'vocq' ? 'cq' : 'bg'] = t.value;
  voSave();
  if (t.id === 'vobg' && t.value) segLoad().catch(() => {});
  if (ME.cam) {
    await meCam(false);
    await meCam(true);
  }
});

/* #картинка в картинке: любое видео звонка (камера или экран друга) поверх других программ */
if (document.pictureInPictureEnabled) {
  const pipAdd = () => {
    for (const v of document.querySelectorAll('#vcg figure>video,#svsg figure>video'))
      if (!v.parentNode.querySelector('.pipb')) {
        const b = document.createElement('button');
        b.className = 'pipb';
        b.type = 'button';
        b.setAttribute('aria-label', tr('Picture in picture'));
        b.title = tr('Picture in picture');
        b.innerHTML = ico('pip');
        v.parentNode.appendChild(b);
      }
    const rf = $('rmfull');
    if (rf && !$('rmpip'))
      rf.insertAdjacentHTML(
        'beforebegin',
        `<button class="tg" id="rmpip">${ico('pip')} ${esc(tr('Picture in picture'))}</button>`
      );
  };
  let pipQ = 0;
  new MutationObserver(() => {
    if (!pipQ)
      pipQ = setTimeout(() => {
        pipQ = 0;
        pipAdd();
      }, 400);
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener(
    'click',
    e => {
      const b = e.target.closest && e.target.closest('.pipb,#rmpip');
      if (!b) return;
      e.stopPropagation();
      e.preventDefault();
      const v = b.id === 'rmpip' ? $('rmvid') : b.parentNode.querySelector('video');
      if (!v) return;
      (document.pictureInPictureElement === v ? document.exitPictureInPicture() : v.requestPictureInPicture()).catch(() =>
        toast(tr('Picture in picture does not work in this browser'))
      );
    },
    true
  );
}

/* #«Вместе» в голосовом канале: YouTube одновременно, общая доска, «Угадай песню». Всё идёт напрямую между людьми (канал данных звонка); кто начал, тот держит всех в ногу */
IC.tv = '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4M10 9l4 2-4 2z"/>';
IC.brush =
  '<path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L11 15.8 8.2 13z"/><path d="M7 14.5c-2 0-3.5 1.5-3.5 3.5 0 1-.5 2-1.5 2.5 1 .5 2.5 1 4 1 2.5 0 4.5-2 4.5-4.5z"/>';
/* VG: k — что открыто, by — кто начал, at — когда начал, seen — соединения, которым уже сказано, что идёт */
const VG = { k: '', by: '', at: 0, seen: new Set(), yt: { id: '', tm: 0, pl: false }, sync: 0, g: null, hb: 0 };
const vgUid = p => String((p && p.id) || '').replace(/^s:/, ''),
  vgAll = m => {
    for (const p of SVV.pcs.values()) rpSend(p, { t: 'vt', ...m });
  };
const vgHost = () => VG.by === SV.uid,
  VGN = { yt: 'Watch YouTube', dr: 'Draw together', gs: 'Guess the song' };
const ytId = u => {
  const m = String(u || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : /^[\w-]{11}$/.test(String(u || '').trim()) ? String(u).trim() : '';
};
function vgBox() {
  let b = $('vtst');
  if (!b) {
    $('svsg').insertAdjacentHTML('beforebegin', '<div id="vtst" hidden></div>');
    b = $('vtst');
  }
  return b;
}
function vgStart(k) {
  if (!SVV.ch) return;
  /* это уже идёт: возвращаемся к нему, а не начинаем заново */
  if (VG.k === k) {
    svvStage();
    vgDraw();
    return;
  }
  vgStop(true);
  VG.k = k;
  VG.by = SV.uid;
  VG.at = Date.now();
  VG.seen = new Set();
  if (k === 'dr') edReset();
  VG.g = null;
  VG.yt = { id: '', tm: 0, pl: false };
  vgHello();
  svvStage();
  vgDraw();
  vgBeat();
}
/* сказать новым соединениям, что идёт. Кто вышел и вернулся, тот снова всё увидит */
function vgHello() {
  for (const p of SVV.pcs.values())
    if (!VG.seen.has(p) && p.dc && p.dc.readyState === 'open') {
      VG.seen.add(p);
      rpSend(p, { t: 'vt', k: 'on', a: VG.k, at: VG.at });
      if (VG.k === 'dr') edAll(p);
    }
}
function vgBeat() {
  clearInterval(VG.hb);
  VG.hb = setInterval(() => {
    if (!SVV.ch || !vgHost() || !VG.k) {
      clearInterval(VG.hb);
      return;
    }
    vgHello();
    if (VG.k === 'yt' && VG.yt.id) vgAll({ k: 'ys', ...ytNow() });
  }, 3000);
}
function vgStop(quiet) {
  if (VG.k && vgHost() && !quiet) vgAll({ k: 'off' });
  clearInterval(VG.hb);
  if (ytP) {
    try {
      ytP.destroy();
    } catch (e) {}
    ytP = null;
  }
  gsAud.pause();
  if (VG.g && VG.g.t) clearTimeout(VG.g.t);
  VG.k = '';
  VG.by = '';
  VG.g = null;
  const b = $('vtst');
  if (b) {
    b.hidden = true;
    b.innerHTML = '';
    b.className = '';
  }
}
function vgHead() {
  return `<div class="vthd"><b>${esc(tr(VGN[VG.k]))}</b><small>${esc(svU(VG.by).name || '')}</small><span class="clgap"></span><button class="tg" data-vt="x">${esc(tr(vgHost() ? 'End for everyone' : 'Close'))}</button></div>`;
}
function vgDraw() {
  const b = vgBox();
  if (!VG.k) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  if (VG.k === 'yt') {
    if (!b.querySelector('#vtyt')) {
      b.innerHTML =
        vgHead() +
        `<div class="vtrow"><input id="vtyl" class="num txt" placeholder="${esc(tr('Paste a YouTube link'))}"><button class="tg" data-vt="ytgo">${ico('play')} ${esc(tr('Show'))}</button></div><div class="vtyw"><div id="vtyt"></div></div>`;
    }
  } else if (VG.k === 'dr') {
    if (!b.querySelector('#vted')) edMount(b);
  } else if (VG.k === 'gs') gsDraw();
}
/* #YouTube */
let ytP = null,
  ytReady = null;
function ytApi() {
  if (window.YT && YT.Player) return Promise.resolve();
  if (!ytReady)
    ytReady = new Promise(r => {
      const pr = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (pr) pr();
        r();
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
  return ytReady;
}
const ytNow = () => {
  let tm = VG.yt.tm,
    pl = VG.yt.pl;
  try {
    if (ytP && ytP.getCurrentTime) {
      tm = ytP.getCurrentTime();
      pl = [1, 3].includes(ytP.getPlayerState()); // 3 — догружается: это не пауза
    }
  } catch (e) {}
  return { id: VG.yt.id, tm: +tm.toFixed(1), pl };
};
async function ytShow(id, tm, pl) {
  VG.yt = { id, tm: tm || 0, pl: !!pl };
  vgDraw();
  await ytApi();
  if (VG.k !== 'yt') return;
  VG.sync = Date.now() + 1500;
  if (!ytP) {
    ytP = new YT.Player('vtyt', {
      videoId: id,
      playerVars: { start: Math.floor(tm || 0), autoplay: pl ? 1 : 0, playsinline: 1, rel: 0 },
      events: {
        onReady: e => {
          VG.sync = Date.now() + 1200;
          if (pl) e.target.playVideo();
        },
        onStateChange: e => {
          if (Date.now() < VG.sync) return;
          if (e.data === 1 || e.data === 2) vgAll({ k: 'ys', ...ytNow() });
        }
      }
    });
    return;
  }
  try {
    const cur = ytP.getVideoData && ytP.getVideoData().video_id;
    if (cur !== id) {
      ytP.loadVideoById(id, tm || 0);
      if (!pl)
        setTimeout(() => {
          try {
            ytP.pauseVideo();
          } catch (e) {}
        }, 800);
      return;
    }
    if (Math.abs(ytP.getCurrentTime() - (tm || 0)) > 2) ytP.seekTo(tm || 0, true);
    if (pl && ![1, 3].includes(ytP.getPlayerState())) ytP.playVideo();
    if (!pl && ytP.getPlayerState() === 1) ytP.pauseVideo();
  } catch (e) {}
}
/* #угадай песню: хозяин выбирает песню из своей библиотеки и 4 похожие на неё. Отрывок в 15 секунд уходит всем напрямую, остальные слушают и угадывают.
   VG.g: r — номер раунда, a — верный ответ, ans — ответы, sc — очки, q — вопрос на экране, rv — показанный ответ, clip — отрывок { r, url }, got — кто получил отрывок,
   mk — подготовка раунда у хозяина (q — поиск, L — список, song и sim — выбранное, wait — отрывок отправляется) */
const gsAud = new Audio();
gsAud.preload = 'auto';
const GSR = 24000, // частота отрывка: моно, 16 бит, около 700 КБ
  GSSEC = 15,
  GSCH = 12000; // байт в одном куске
const gsWho = x => x.artist || '';
/* популярное из интернета: только названия для вариантов ответа, если в библиотеке мало песен */
async function gsPool() {
  const j = await (await net(AU + '/tracks/trending?time=week&limit=80&app_name=Voxelify', 15000)).json();
  return (j.data || []).map(x => ({ id: 'au:' + x.id, name: x.title, artist: (x.user && x.user.name) || '', web: 1 }));
}
/* файл песни или её поток */
async function gsBlob(t) {
  const u = !t.blob && plSrc(t);
  const b = t.blob || (u ? await (await net(u, 30000)).blob() : await getBlob(t.id));
  if (!b) throw new Error('file');
  return b;
}
/* файл WAV из готовых отсчётов */
function gsWav(pcm) {
  const h = new DataView(new ArrayBuffer(44)),
    w = (o, x) => [...x].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  h.setUint32(4, 36 + pcm.byteLength, true);
  w(8, 'WAVEfmt ');
  h.setUint32(16, 16, true);
  h.setUint16(20, 1, true);
  h.setUint16(22, 1, true);
  h.setUint32(24, GSR, true);
  h.setUint32(28, GSR * 2, true);
  h.setUint16(32, 2, true);
  h.setUint16(34, 16, true);
  w(36, 'data');
  h.setUint32(40, pcm.byteLength, true);
  return new Blob([h, pcm], { type: 'audio/wav' });
}
/* вырезать из песни 15 секунд: случайное место, но не самое начало и не конец */
async function gsCut(t) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    ab = await (await gsBlob(t)).arrayBuffer(),
    B = await new Promise((ok, no) => {
      const p = new C(1, 1, GSR).decodeAudioData(ab, ok, no);
      if (p && p.then) p.then(ok, no);
    }),
    sr = B.sampleRate,
    n = Math.min(B.length, GSSEC * sr),
    from = Math.min(20 * sr, B.length - n),
    at = Math.floor(from + Math.random() * Math.max(0, Math.min(60 * sr, B.length - n - from))),
    D = [...Array(Math.min(2, B.numberOfChannels))].map((_, i) => B.getChannelData(i)),
    out = new Int16Array(n),
    fd = sr * 0.05;
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (const d of D) v += d[at + i] / D.length;
    out[i] = Math.max(-1, Math.min(1, v * Math.min(1, i / fd, (n - i) / fd))) * 32767;
  }
  return out;
}
/* отправить отрывок одному человеку по кускам, чтобы не мешать разговору */
async function gsSend(p, r, u8) {
  const n = Math.ceil(u8.length / GSCH);
  for (let i = 0; i < n; i++) {
    let w = 0;
    while (p.dc.readyState === 'open' && p.dc.bufferedAmount > 200000 && w++ < 400) await new Promise(ok => setTimeout(ok, 30));
    if (p.dc.readyState !== 'open') return;
    rpSend(p, { t: 'vt', k: 'gc', r, i, n, d: btoa(String.fromCharCode(...u8.subarray(i * GSCH, (i + 1) * GSCH))) });
  }
}
/* угадывающий собирает отрывок и отвечает, что готов */
function gsPart(p, m) {
  const g = (VG.g = VG.g || {}),
    n = +m.n,
    i = +m.i;
  if (!(n > 0 && n <= 70 && i >= 0 && i < n) || typeof m.d !== 'string' || m.d.length > GSCH * 1.4) return;
  if (!g.in || g.in.r !== +m.r) g.in = { r: +m.r, n, L: [], got: 0 };
  const x = g.in;
  if (n !== x.n || x.L[i]) return;
  try {
    x.L[i] = Uint8Array.from(atob(m.d), c => c.charCodeAt(0));
  } catch (e) {
    return;
  }
  if (++x.got < n) return;
  const pcm = new Uint8Array(x.L.reduce((a, b) => a + b.length, 0));
  let o = 0;
  for (const b of x.L) {
    pcm.set(b, o);
    o += b.length;
  }
  gsClip(x.r, gsWav(pcm));
  g.in = null;
  rpSend(p, { t: 'vt', k: 'gk', r: x.r });
}
/* запомнить отрывок раунда, прошлый забыть */
function gsClip(r, blob) {
  const g = VG.g;
  if (g.clip) URL.revokeObjectURL(g.clip.url);
  g.clip = { r, url: URL.createObjectURL(blob) };
}
function gsShuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/* похожие песни из библиотеки: выше стоят тот же автор, альбом, язык букв и близкий темп */
function gsSim(L, x) {
  const cyr = y => /[а-яё]/i.test(y.name + gsWho(y)),
    pts = y =>
      (gsWho(x) && gsWho(y).toLowerCase() === gsWho(x).toLowerCase() ? 2 : 0) +
      (x.album && y.album === x.album ? 1 : 0) +
      (cyr(x) === cyr(y) ? 1 : 0) +
      (x.bpm && y.bpm ? Math.max(0, 2 - Math.abs(x.bpm - y.bpm) / 12) : 0) +
      Math.random();
  return L.map(y => [pts(y), y])
    .sort((a, b) => b[0] - a[0])
    .map(z => z[1]);
}
/* хозяин готовит раунд */
function gsPick() {
  if (!vgHost()) return;
  const g = (VG.g = VG.g || {});
  clearTimeout(g.t);
  gsAud.pause();
  Object.assign(g, { q: null, rv: null, over: false, sc: g.sc || {}, mk: { q: '', L: [], song: null, sim: [], n: 0 } });
  gsDraw();
  gsLoad();
}
/* список для выбора: библиотека, а после выбора песни похожие на неё. Если своих песен мало, варианты ответа добираются из интернета */
async function gsLoad() {
  const g = VG.g,
    m = g && g.mk;
  if (!m) return;
  const n = ++m.n,
    q = m.q.toLowerCase(),
    seen = new Set(m.song ? [m.song, ...m.sim].map(x => onKey(x.name, gsWho(x))) : []),
    uniq = L =>
      L.filter(x => {
        const k = x && x.name && onKey(x.name, gsWho(x));
        return k && !seen.has(k) && seen.add(k);
      });
  let L = tracks.filter(
    t =>
      !t.radio &&
      (t.name + ' ' + gsWho(t)).toLowerCase().includes(q) &&
      /* угадываемая песня: не слишком короткая и не часовой микс, его долго готовить */
      (m.song || ((t.dur || 60) >= 20 && (t.dur || 0) <= 1200))
  );
  L = uniq(m.song ? gsSim(L, m.song) : L);
  if (m.song && m.sim.length + L.length < 4) {
    m.busy = true;
    gsList();
    try {
      L.push(
        ...uniq(
          q
            ? (await auFetch(m.q)).map(x => ({ id: 'au:' + x.id, name: x.title, artist: (x.user && x.user.name) || '', web: 1 }))
            : gsShuffle(await gsPool())
        )
      );
    } catch (e) {
      if (m.n === n) toast(tr('Couldn’t load the songs'));
    }
    if (VG.g !== g || g.mk !== m || m.n !== n) return;
  }
  m.L = L.slice(0, 200);
  m.busy = false;
  gsList();
}
const gsTaken = (m, x) => (m.song && m.song.id === x.id) || m.sim.some(y => y.id === x.id);
/* строки списка рисуются отдельно от поля поиска, чтобы при наборе не терялся курсор */
function gsList() {
  const b = $('gsl'),
    m = VG.g && VG.g.mk;
  if (!b || !m) return;
  b.innerHTML = m.busy
    ? `<p class="hint">${esc(tr('Searching…'))}</p>`
    : m.L.map((x, i) =>
        gsTaken(m, x)
          ? ''
          : `<div class="gsi">${x.web ? '' : `<button class="g" data-vt="gspl" data-i="${i}" aria-label="${esc(tr('Listen'))}">${ico(m.pl === x.id ? 'pause' : 'play')}</button>`}<div><b>${esc(x.name)}</b><small>${esc(gsWho(x))}</small></div>${m.sim.length < 4 ? `<button class="tg" data-vt="gsad" data-i="${i}">${esc(tr(m.song ? 'Add' : 'Choose'))}</button>` : ''}</div>`
      ).join('') || `<p class="hint">${esc(tr('Nothing found'))}</p>`;
}
/* кнопки игры у хозяина */
function gsTap(k, i) {
  if (!vgHost()) return;
  const g = VG.g || (VG.g = {}),
    m = g.mk,
    x = m && m.L[+i];
  if (k === 'gsgo') {
    clearTimeout(g.t);
    VG.g = {};
    gsPick();
  } else if (k === 'gsnx') gsPick();
  else if (k === 'gsfi') {
    vgAll({ k: 'ge', sc: g.sc || {} });
    gsEnd(g.sc);
  } else if (!m) return;
  else if (m.wait) return;
  else if (k === 'gspl' && x) {
    /* хозяин слушает песню, чтобы не ошибиться; остальные этого не слышат */
    if (m.pl === x.id) {
      m.pl = '';
      gsAud.pause();
    } else {
      m.pl = x.id;
      gsAud.pause();
      gsBlob(x)
        .then(b => {
          if (m.pl !== x.id || VG.g.mk !== m) return;
          URL.revokeObjectURL(m.url || '');
          gsPlay((m.url = URL.createObjectURL(b)), Math.min(30, (x.dur || 0) / 3));
        })
        .catch(() => toast(tr('Couldn’t play this file')));
    }
    gsList();
  } else if (k === 'gsad' && x) {
    m.pl = '';
    gsAud.pause();
    if (!m.song) m.song = x;
    else if (m.sim.length < 4 && !gsTaken(m, x)) m.sim.push(x);
    const fresh = !m.sim.length || m.q;
    m.q = '';
    gsDraw();
    if (fresh) gsLoad();
  } else if (k === 'gsrm') {
    if (+i < 0) {
      m.song = null;
      m.sim = [];
      m.q = '';
    } else m.sim.splice(+i, 1);
    gsDraw();
    if (+i < 0) gsLoad();
  } else if (k === 'gsau') {
    for (const y of m.L) if (m.sim.length < 4 && !gsTaken(m, y)) m.sim.push(y);
    gsDraw();
  } else if (k === 'gsst') gsStart();
}
let gsTm = 0;
document.addEventListener('input', e => {
  if (e.target.id !== 'gsin' || !VG.g || !VG.g.mk) return;
  VG.g.mk.q = e.target.value.trim();
  clearTimeout(gsTm);
  gsTm = setTimeout(gsLoad, 400);
});
/* начать раунд: вырезать отрывок, раздать всем и, когда он дошёл, показать вопрос. Кого-то ждём не дольше 20 секунд */
async function gsStart() {
  const g = VG.g,
    m = g && g.mk;
  if (!m || !m.song || m.sim.length < 4 || m.wait || !vgHost()) return;
  m.wait = true;
  m.pl = '';
  gsAud.pause();
  gsDraw();
  const live = () => VG.g === g && g.mk === m && vgHost();
  let pcm;
  try {
    pcm = await gsCut(m.song);
  } catch (e) {
    if (!live()) return;
    m.wait = false;
    toast(tr('Couldn’t play this file'));
    gsDraw();
    return;
  }
  if (!live()) return;
  const o = gsShuffle([m.song, ...m.sim]),
    P = [...SVV.pcs].filter(([, p]) => p.dc && p.dc.readyState === 'open');
  g.r = (g.r || 0) + 1;
  g.a = o.indexOf(m.song);
  g.ans = { [g.r]: {} };
  g.got = new Set();
  gsClip(g.r, gsWav(pcm));
  const u8 = new Uint8Array(pcm.buffer);
  P.forEach(([, p]) => gsSend(p, g.r, u8).catch(() => {}));
  for (let i = 0; i < 200 && live() && P.some(([u]) => !g.got.has(u) && SVV.pcs.has(u)); i++) await new Promise(r => setTimeout(r, 100));
  if (!live()) return;
  g.mk = null;
  const q = { r: g.r, n: g.r, o: o.map(x => (x.name + (gsWho(x) ? ' — ' + gsWho(x) : '')).slice(0, 90)) };
  vgAll({ k: 'gq', ...q });
  gsQ(q);
  g.t = setTimeout(gsReveal, 15500);
}
/* показать ответ */
function gsReveal() {
  const g = VG.g;
  if (!g || !g.q || !vgHost() || (g.rv && g.rv.r === g.r)) return;
  clearTimeout(g.t);
  const A = g.ans[g.r] || {};
  for (const u in A) if (A[u].i === g.a) g.sc[u] = (g.sc[u] || 0) + 50 + Math.max(0, Math.round((15000 - A[u].ms) / 300));
  const m = { r: g.r, a: g.a, sc: g.sc };
  vgAll({ k: 'gr', ...m });
  gsR(m);
}
function gsPlay(src, off) {
  gsAud.src = src;
  gsAud.volume = 0.8;
  gsAud.onloadedmetadata = () => {
    try {
      gsAud.currentTime = off;
    } catch (e) {}
    gsAud.play().catch(() => {});
  };
}
function gsQ(m) {
  if (!VG.g) VG.g = {};
  Object.assign(VG.g, { q: m, me: null, rv: null, over: false, st: Date.now() });
  /* отрывок не дошёл: вопрос виден, но звука нет */
  if (VG.g.clip && VG.g.clip.r === m.r) gsPlay(VG.g.clip.url, 0);
  clearTimeout(VG.g.stop);
  VG.g.stop = setTimeout(() => gsAud.pause(), 15000);
  gsDraw();
}
function gsR(m) {
  if (!VG.g) VG.g = {};
  VG.g.rv = m;
  VG.g.sc = m.sc;
  clearTimeout(VG.g.stop);
  gsAud.pause();
  gsDraw();
}
function gsEnd(sc) {
  gsAud.pause();
  if (!VG.g) VG.g = {};
  Object.assign(VG.g, { over: true, sc: sc || {}, q: null, mk: null });
  gsDraw();
}
/* ответ угадывающего уходит хозяину; сам хозяин не угадывает */
function gsAnswer(i) {
  const g = VG.g;
  if (!g || !g.q || vgHost() || g.me != null || (g.rv && g.rv.r === g.q.r)) return;
  g.me = i;
  const p = SVV.pcs.get(VG.by);
  if (p) rpSend(p, { t: 'vt', k: 'ga', r: g.q.r, i, ms: Date.now() - g.st });
  gsDraw();
}
function gsBoard(sc) {
  const L = Object.entries(sc || {}).sort((a, b) => b[1] - a[1]);
  return L.length
    ? `<ol class="gssc">${L.map(([u, n]) => `<li><b>${esc(svU(u).name || '?')}</b><span>${n}</span></li>`).join('')}</ol>`
    : '';
}
/* подготовка раунда на экране хозяина */
function gsMkHtml(m) {
  const chip = (x, i) =>
    `<span${i < 0 ? ' class="key"' : ''}><b>${esc(x.name)}</b><button class="g" data-vt="gsrm" data-i="${i}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button></span>`;
  return `<div class="gsbig">${esc(tr(m.song ? 'Add 4 similar songs' : 'Choose the song to guess'))}</div>${m.song ? `<div class="gsch">${chip(m.song, -1)}${m.sim.map(chip).join('')}</div>` : ''}${
    m.sim.length < 4
      ? `<div class="vtrow"><input id="gsin" class="num txt" placeholder="${esc(tr('Song or artist'))}" value="${esc(m.q)}">${m.song ? `<button class="tg" data-vt="gsau">${ico('spark')} ${esc(tr('Pick for me'))}</button>` : ''}</div><div id="gsl"></div>`
      : `<div class="vtrow"><button class="tg on" data-vt="gsst"${m.wait ? ' disabled' : ''}>${m.wait ? '<span class="spin"></span>' : ico('play')} ${esc(tr(m.wait ? 'Loading…' : 'Start'))}</button></div>`
  }`;
}
function gsDraw() {
  const b = vgBox();
  if (VG.k !== 'gs') return;
  const g = VG.g || {},
    q = g.q,
    host = vgHost(),
    btn = (k, i, t) => `<button class="tg" data-vt="${k}">${ico(i)} ${esc(tr(t))}</button>`;
  let h = vgHead();
  if (g.over) {
    const L = Object.entries(g.sc || {}).sort((a, b) => b[1] - a[1]);
    h += `<div class="gsbig">${esc(tr('The game is over'))}</div>${L.length ? `<div class="gswin">${esc(trf('Winner: {name}', { name: svU(L[0][0]).name || '?' }))}</div>` : ''}${gsBoard(g.sc)}${host ? `<div class="vtrow">${btn('gsgo', 'play', 'Play again')}</div>` : ''}`;
  } else if (g.mk && host) h += gsMkHtml(g.mk);
  else if (!q)
    h += host
      ? `<div class="vtrow">${btn('gsgo', 'play', 'Start the game')}</div>`
      : `<div class="gsbig">${esc(tr('Waiting for the start…'))}</div>`;
  else {
    const rv = g.rv && g.rv.r === q.r ? g.rv : null,
      cls = i => (rv ? (i === rv.a ? 'ok' : g.me === i ? 'no' : '') : g.me === i ? 'on' : host && i === g.a ? 'key' : '');
    h += `<div class="gsr">${esc(trf('Round {r}', { r: q.r }))}</div><div class="gsbig">${esc(tr(host && !rv ? 'The others are guessing' : 'Which song is it?'))}</div>${rv ? '' : `<div class="gsbar"><i style="animation-duration:15s"></i></div>`}<div class="gsopt">${q.o.map((t, i) => `<button data-gs="${i}" class="${cls(i)}"${host || g.me != null || rv ? ' disabled' : ''}>${esc(t)}</button>`).join('')}</div>${rv ? gsBoard(rv.sc) + (host ? `<div class="vtrow">${btn('gsnx', 'play', 'Next song')}${btn('gsfi', 'x', 'Finish the game')}</div>` : '') : ''}`;
  }
  b.innerHTML = h;
  b.hidden = false;
  gsList();
}
/* #сообщения */
function vgMsg(p, m) {
  if (!SVV.ch) return;
  const u = vgUid(p);
  if (m.k === 'on') {
    if (VG.k === m.a && VG.by === u) return;
    /* начали двое, пока не было связи: остаётся то, что начато позже, иначе оба закроют друг друга */
    if (vgHost() && VG.k && (+m.at || Infinity) < VG.at) return;
    const was = VG.k;
    vgStop(true);
    VG.k = String(m.a);
    VG.by = u;
    if (!VGN[VG.k]) {
      VG.k = '';
      return;
    }
    if (VG.k === 'dr') edReset();
    if (!was) toast(trf('{name} started: {what}', { name: svU(u).name || '?', what: tr(VGN[VG.k]) }));
    vgDraw();
  } else if (m.k === 'off') {
    if (VG.by === u) vgStop(true);
  } else if (
    VG.by !== u &&
    !((m.k === 'ga' || m.k === 'gk') && vgHost()) &&
    !(VG.k === 'yt' && m.k === 'ys') &&
    !(VG.k === 'dr' && /^e[mps]$/.test(m.k))
  )
    return;
  else if (m.k === 'ys' && VG.k === 'yt' && ytId(m.id)) ytShow(ytId(m.id), +m.tm || 0, !!m.pl);
  else if (VG.k === 'dr') edMsg(p, m);
  else if (VG.k === 'gs' && m.k === 'gq' && Array.isArray(m.o)) gsQ({ r: +m.r, n: +m.n, o: m.o.map(String).slice(0, 5) });
  else if (VG.k === 'gs' && m.k === 'gc' && VG.by === u) gsPart(p, m);
  else if (VG.k === 'gs' && m.k === 'gk' && vgHost() && VG.g && VG.g.got && +m.r === VG.g.r) VG.g.got.add(u);
  else if (VG.k === 'gs' && m.k === 'gr') gsR({ r: +m.r, a: +m.a, sc: m.sc && typeof m.sc === 'object' ? m.sc : {} });
  else if (VG.k === 'gs' && m.k === 'ge') gsEnd(m.sc && typeof m.sc === 'object' ? m.sc : {});
  else if (VG.k === 'gs' && m.k === 'ga' && vgHost() && VG.g && +m.r === VG.g.r) {
    const A = (VG.g.ans[VG.g.r] = VG.g.ans[VG.g.r] || {});
    if (!A[u]) A[u] = { i: +m.i, ms: Math.max(0, Math.min(15000, +m.ms || 15000)) };
    /* ответили все: ждать конца отрывка не нужно */
    if (Object.keys(A).length >= SVV.pcs.size) gsReveal();
  }
}
/* #кнопка в голосовой панели, меню и нажатия */
/* меню «Вместе»: YouTube, рисование, угадай песню */
function svvTogether(b) {
  const r = b.getBoundingClientRect();
  showMenu(r.left, r.bottom + 4, [
    { ic: 'tv', l: tr('Watch YouTube'), f: () => vgStart('yt') },
    { ic: 'brush', l: tr('Draw together'), f: () => vgStart('dr') },
    { ic: 'note', l: tr('Guess the song'), f: () => vgStart('gs') },
    ...(VG.k && vgHost() ? [{ ic: 'x', l: tr('End for everyone'), f: () => vgStop() }] : [])
  ]);
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#vtst [data-vt],#vtst [data-gs]');
  if (!t) return;
  if (t.dataset.gs != null) {
    gsAnswer(+t.dataset.gs);
    return;
  }
  const k = t.dataset.vt;
  if (k === 'x') {
    vgStop();
    return;
  }
  if (/^gs/.test(k)) {
    gsTap(k, t.dataset.i);
    return;
  }
  if (k === 'ytgo') {
    const id = ytId($('vtyl').value);
    if (!id) {
      toast(tr('This is not a YouTube link'));
      return;
    }
    ytShow(id, 0, true).then(() => vgAll({ k: 'ys', id, tm: 0, pl: true }));
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.id === 'vtyl') {
    const b = $('vtst').querySelector('[data-vt="ytgo"]');
    if (b) b.click();
  }
});
