/* ================= #звук из видео ================= */
/* Браузер сам играет mp4, mov, m4v, webm, 3gp и mkv. Из avi, flv и ts звук достаётся здесь: сама картинка для музыки не нужна */
const VIDX = /\.(mp4|m4v|webm|mov|mkv|3gp|3g2|avi|flv|ts|mts|m2ts|wmv|asf|mpg|mpeg|vob|ogv)$/i;
const fcc = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
/* читает большой файл кусками по 8 МБ, чтобы не держать его в памяти целиком */
function vidReader(f) {
  const S = 8 << 20;
  let at = 0,
    b = new Uint8Array(0);
  return async (p, n) => {
    if (p < at || p + n > at + b.length) {
      at = p;
      b = new Uint8Array(await f.slice(p, p + Math.max(S, n)).arrayBuffer());
    }
    return b.subarray(p - at, p - at + n);
  };
}
/* заголовок для одного кадра aac: k = [вид, номер частоты, каналы]. Виды 5 и 29 (HE-AAC) в таком файле пишутся как обычный 2 */
const adtsH = ([o, r, c], n) => {
  const l = n + 7,
    k = o > 4 ? 2 : o;
  return new Uint8Array([
    0xff,
    0xf1,
    ((k - 1) << 6) | (r << 2) | (c >> 2),
    ((c & 3) << 6) | (l >> 11),
    (l >> 3) & 255,
    ((l & 7) << 5) | 31,
    0xfc
  ]);
};
const ascK = (a, b) => [a >> 3, ((a & 7) << 1) | (b >> 7), (b >> 3) & 15];
/* #avi: дорожка mp3 или несжатый звук */
async function vidAvi(f) {
  const rd = vidReader(f),
    out = [];
  let p = 0,
    str = -1,
    aud = false,
    id = '',
    fmt = null;
  while (p + 8 <= f.size) {
    const h = await rd(p, Math.min(12, f.size - p)),
      k = fcc(h, 0),
      n = (h[4] | (h[5] << 8) | (h[6] << 16) | (h[7] << 24)) >>> 0;
    if (k === 'RIFF' || k === 'LIST') {
      p += 12;
      continue;
    }
    if (k === 'strh') {
      str++;
      aud = fcc(await rd(p + 8, 4), 0) === 'auds';
    } else if (k === 'strf' && aud && !fmt) {
      fmt = (await rd(p + 8, n)).slice();
      id = String(str).padStart(2, '0') + 'wb';
      if (![1, 0x55].includes(fmt[0] | (fmt[1] << 8))) return null;
    } else if (id && k === id && n) out.push((await rd(p + 8, n)).slice());
    p += 8 + n + (n & 1);
  }
  if (!out.length) return null;
  if (fmt[0] === 0x55) return { x: 'mp3', t: 'audio/mpeg', out };
  const len = out.reduce((s, x) => s + x.length, 0),
    H = new Uint8Array(44),
    v = new DataView(H.buffer);
  [...'RIFF    WAVEfmt '].forEach((c, i) => (H[i] = c.charCodeAt(0)));
  v.setUint32(4, 36 + len, true);
  v.setUint32(16, 16, true);
  H.set(fmt.subarray(0, 16), 20);
  [...'data'].forEach((c, i) => (H[36 + i] = c.charCodeAt(0)));
  v.setUint32(40, len, true);
  return { x: 'wav', t: 'audio/wav', out: [H, ...out] };
}
/* #flv: mp3 как есть, кадры aac получают свой заголовок */
async function vidFlv(f) {
  const rd = vidReader(f),
    out = [],
    h0 = await rd(0, 9);
  if (fcc(h0, 0).slice(0, 3) !== 'FLV') return null;
  let p = ((h0[5] << 24) | (h0[6] << 16) | (h0[7] << 8) | h0[8]) + 4,
    x = '',
    cfgA = null;
  while (p + 11 < f.size) {
    const h = await rd(p, 11),
      n = (h[1] << 16) | (h[2] << 8) | h[3];
    if ((h[0] & 31) === 8 && n > 1) {
      const d = await rd(p + 11, n),
        k = d[0] >> 4;
      if (k === 2 || k === 14) {
        x = 'mp3';
        out.push(d.slice(1));
      } else if (k === 10) {
        x = 'aac';
        if (d[1] === 0) cfgA = ascK(d[2], d[3]);
        else if (cfgA) out.push(adtsH(cfgA, n - 2), d.slice(2));
      } else return null;
    }
    p += 11 + n + 4;
  }
  return out.length ? { x, t: x === 'mp3' ? 'audio/mpeg' : 'audio/aac', out } : null;
}
/* #ts, mts, m2ts: пакеты по 188 байт, из них собирается звуковая дорожка */
async function vidTs(f) {
  const rd = vidReader(f),
    h = await rd(0, Math.min(400, f.size)),
    off = h[0] === 0x47 && h[188] === 0x47 ? 0 : h[4] === 0x47 && h[196] === 0x47 ? 4 : -1;
  if (off < 0) return null;
  const S = 188 + off,
    out = [];
  let pmt = -1,
    pid = -1,
    x = '';
  for (let p = 0; p + S <= f.size; p += S) {
    const b = await rd(p, S),
      q = off;
    if (b[q] !== 0x47) continue;
    const id = ((b[q + 1] & 31) << 8) | b[q + 2],
      st = b[q + 1] & 64;
    if (!(b[q + 3] & 16) || (id !== 0 && id !== pmt && id !== pid)) continue;
    let d = b.subarray(q + 4 + (b[q + 3] & 32 ? b[q + 4] + 1 : 0));
    if (id === pid) {
      if (st) {
        if (d[0] || d[1] || d[2] !== 1) continue;
        d = d.subarray(9 + d[8]);
      } else if (!out.length) continue;
      if (d.length) out.push(d.slice());
    } else if (st && pid < 0) {
      d = d.subarray(1 + d[0]);
      const end = 3 + (((d[1] & 15) << 8) | d[2]) - 4;
      if (id === 0) {
        for (let i = 8; i + 4 <= end; i += 4) if (d[i] | d[i + 1]) pmt = ((d[i + 2] & 31) << 8) | d[i + 3];
      } else
        for (let i = 12 + (((d[10] & 15) << 8) | d[11]); i + 5 <= end; i += 5 + (((d[i + 3] & 15) << 8) | d[i + 4]))
          if (pid < 0 && [3, 4, 15].includes(d[i])) {
            pid = ((d[i + 1] & 31) << 8) | d[i + 2];
            x = d[i] === 15 ? 'aac' : 'mp3';
          }
    }
  }
  return out.length ? { x, t: x === 'mp3' ? 'audio/mpeg' : 'audio/aac', out } : null;
}
/* #mp4 и m4a: части moov — [имя, начало содержимого, конец] */
function mp4Kids(b, p, end) {
  const L = [];
  while (p + 8 <= end) {
    const n = ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
    if (n < 8) break;
    L.push([fcc(b, p + 4), p + 8, Math.min(end, p + n)]);
    p += n;
  }
  return L;
}
/* moov целиком и его место в файле; он бывает и в начале, и в конце */
async function mp4Moov(f) {
  for (let p = 0; p + 8 <= f.size; ) {
    const h = new DataView(await f.slice(p, p + 16).arrayBuffer());
    let n = h.getUint32(0);
    if (n === 1 && h.byteLength > 15) n = h.getUint32(8) * 2 ** 32 + h.getUint32(12);
    if (!n) n = f.size - p;
    if (n < 8) return null;
    if (h.getUint32(4) === 0x6d6f6f76) return n > 1 << 26 ? null : { at: p, b: new Uint8Array(await f.slice(p, p + n).arrayBuffer()) };
    p += n;
  }
  return null;
}
/* звуковая дорожка: место в moov и её таблицы */
function mp4Aud(b) {
  const kid = (r, n) => r && mp4Kids(b, r[1], r[2]).find(x => x[0] === n);
  for (const tk of mp4Kids(b, 8, b.length).filter(x => x[0] === 'trak')) {
    const md = kid(tk, 'mdia'),
      h = kid(md, 'hdlr'),
      s = kid(kid(md, 'minf'), 'stbl');
    if (h && s && fcc(b, h[1] + 8) === 'soun') return { tk, s: n => kid(s, n) };
  }
  return null;
}
/* Звук HE-AAC v2 из mp4 старые браузеры и программа (Chrome 130) не открывают: «2 канала, а в файле 1». Те же кадры, переложенные в aac, играют везде и без потери качества */
async function vidMp4(f) {
  const m = await mp4Moov(f),
    A = m && mp4Aud(m.b);
  if (!A) return null;
  const b = m.b,
    u = p => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0,
    sd = A.s('stsd'),
    sz = A.s('stsz'),
    sc = A.s('stsc'),
    co = A.s('stco') || A.s('co64');
  if (!sd || !sz || !sc || !co || fcc(b, sd[1] + 12) !== 'mp4a') return null;
  let p = sd[1] + 16;
  while (p < sd[2] && fcc(b, p) !== 'esds') p++;
  if (p >= sd[2]) return null;
  p += 8;
  /* внутри esds вложены описания: 3 → 4 → 5, в пятом настройки звука */
  const tag = k => {
    if (b[p++] !== k) return false;
    while (b[p++] & 128);
    return true;
  };
  if (!tag(3)) return null;
  p += 3;
  if (!tag(4) || b[p] !== 0x40) return null;
  p += 13;
  if (!tag(5)) return null;
  const k = ascK(b[p], b[p + 1]);
  if (!k[0] || k[0] > 29 || k[1] > 12 || !k[2]) return null;
  const rdr = vidReader(f),
    out = [],
    one = u(sz[1] + 4),
    N = u(sz[1] + 8),
    C = u(co[1] + 4),
    M = u(sc[1] + 4),
    big = co[0] === 'co64';
  for (let c = 0, e = 0, i = 0; c < C && i < N; c++) {
    while (e + 1 < M && u(sc[1] + 8 + (e + 1) * 12) <= c + 1) e++;
    let at = big ? u(co[1] + 8 + c * 8) * 2 ** 32 + u(co[1] + 12 + c * 8) : u(co[1] + 8 + c * 4);
    for (let q = u(sc[1] + 12 + e * 12); q > 0 && i < N; q--, i++) {
      const n = one || u(sz[1] + 12 + i * 4);
      if (at + n > f.size) return null;
      if (n) out.push(adtsH(k, n), (await rdr(at, n)).slice());
      at += n;
    }
  }
  return out.length ? { x: 'aac', t: 'audio/aac', out } : null;
}
/* то же видео без звуковой дорожки: из него берётся кадр для обложки, когда мешает звук */
async function vidMuted(f) {
  const m = await mp4Moov(f).catch(() => null),
    A = m && mp4Aud(m.b);
  if (!A) return null;
  const p = m.at + A.tk[1] - 4;
  return new File([f.slice(0, p), 'free', f.slice(p + 4)], f.name, { type: f.type });
}
/* есть ли в mkv или mp4 только звук кинотеатра (AC3, DTS): браузер показал бы такое видео молча */
async function vidMute(f) {
  const N = 2 << 20,
    s = new TextDecoder('latin1').decode(
      await new Blob([f.slice(0, N), f.size > N ? f.slice(Math.max(N, f.size - N)) : '']).arrayBuffer()
    );
  if (/\.(mkv|webm)$/i.test(f.name)) return /A_(AC3|EAC3|DTS|TRUEHD|MLP)/.test(s) && !/A_(AAC|OPUS|VORBIS|MPEG|FLAC|PCM)/.test(s);
  return /(ac-3|ec-3|dts[ceh])\0{6}\0\x01/.test(s) && !/(mp4a|Opus|fLaC|alac)\0{6}\0\x01/.test(s);
}
/* откроет ли браузер этот файл как звук */
const vidPlays = f =>
  new Promise(res => {
    const e = new Audio(),
      u = URL.createObjectURL(f),
      end = v => {
        clearTimeout(tm);
        e.oncanplay = e.onerror = null;
        e.removeAttribute('src');
        URL.revokeObjectURL(u);
        res(v);
      },
      tm = setTimeout(() => end(true), 6000);
    e.preload = 'auto';
    e.oncanplay = () => end(true); // длины мало: она известна и у звука, который браузер не раскодирует
    e.onerror = () => end(false);
    e.src = u;
  });
/* видео → файл, который можно слушать; null — такой звук браузер не умеет. У переложенного файла в orig лежит исходный: из него берутся метки и обложка */
async function vidSound(f) {
  const x = (f.name.split('.').pop() || '').toLowerCase(),
    g = { avi: vidAvi, flv: vidFlv, ts: vidTs, mts: vidTs, m2ts: vidTs }[x];
  if (!g) {
    if (await vidMute(f)) return null;
    if (await vidPlays(f)) return f;
  }
  const o = await (g || vidMp4)(f).catch(() => null);
  if (!o) return null;
  const r = new File(o.out, f.name.replace(/\.[^.]+$/, '') + '.' + o.x, { type: o.t });
  r.orig = f;
  return (await vidPlays(r)) ? r : null;
}
/* трек из библиотеки не открылся: перекладываем его звук и сохраняем вместо старого файла. true — можно включать снова */
async function vidFix(t) {
  if (!t || t.stream || t.radio || t._fx) return false;
  t._fx = 1;
  try {
    const b = await getBlob(t.id);
    if (!b) return false;
    const s = await vidSound(new File([b], t.fn || 'x.mp4', { type: b.type }));
    if (!s || !s.orig) return false;
    const m = await getMetaById(t.id);
    if (!m) return false;
    m.fn = t.fn = s.name;
    m.size = t.size = s.size;
    if (!m.cover) {
      const c = await vidCover(s.orig);
      if (c) m.cover = t.cover = c;
    }
    if (!db) mem.find(x => x.meta.id === t.id).blob = s;
    else {
      const x = db.transaction('blobs', 'readwrite');
      x.objectStore('blobs').put(s, t.id);
      await new Promise((y, n) => {
        x.oncomplete = y;
        x.onerror = x.onabort = n;
      });
    }
    await saveMeta(m);
    return true;
  } catch (e) {
    return false;
  }
}
/* обложка из кадра видео */
async function vidCover(f) {
  if (!isVid(f)) return '';
  const c = (await vidFrame(f, 512)) || (await vidMuted(f).then(x => x && vidFrame(x, 512)));
  return c ? toCover(c) : '';
}
