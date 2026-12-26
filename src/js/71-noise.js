/* ─── Своё шумоподавление ─── */
/* ================= #Шумоподавление ================= */
/* Чем отличается от браузерного: шум убавляется, но звук никогда не выключается полностью, поэтому тихий голос не пропадает.
   Звук делится на 513 частот. Для каждой программа помнит, сколько там обычно шума (вентилятор, улица, шипение), и делает её тише,
   когда голоса в ней нет. Работает в отдельном потоке, задержка около 20 мс */
const NSL = [
  ['', 'Turned off'],
  ['soft', 'Gentle'],
  ['hard', 'Strong']
];
/* ниже какого уровня частоту не опускаем: 0.25 — вчетверо тише, 0.08 — в двенадцать раз. pause — ещё тише между словами */
const NSF = { soft: { floor: 0.25, pause: 1 }, hard: { floor: 0.08, pause: 0.4 } };
const NSW = `
class VxNoise extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions, N = (this.N = 1024), H = (this.H = 256), K = (this.K = N / 2 + 1);
    this.floor = p.floor; this.pause = p.pause;
    this.in = new Float32Array(N); this.out = new Float32Array(N + H); this.pos = 0; this.rd = new Float32Array(H);
    this.w = Float32Array.from({ length: N }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)));
    this.re = new Float32Array(N); this.im = new Float32Array(N);
    this.cos = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / N));
    this.sin = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / N));
    this.rev = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1, q = N >> 1; b < N; b <<= 1, q >>= 1) if (i & b) r |= q; return r; });
    this.S = new Float32Array(K); this.mn = new Float32Array(K).fill(1e9); this.mt = new Float32Array(K).fill(1e9);
    this.ns = new Float32Array(K); this.sp = new Float32Array(K); this.g = new Float32Array(K).fill(1); this.pr = new Float32Array(K); this.gg = new Float32Array(K);
    this.n = 0; this.L = Math.round((0.7 * sampleRate) / H); this.pg = 1; this.hold = 0;
    this.lo = Math.round((250 * N) / sampleRate); this.hi = Math.round((4000 * N) / sampleRate);
  }
  /* быстрое преобразование Фурье: звук в частоты и обратно */
  fft(re, im) {
    const N = this.N;
    for (let i = 0; i < N; i++) { const j = this.rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= N; s <<= 1) {
      const h = s >> 1, st = N / s;
      for (let i = 0; i < N; i += s)
        for (let j = 0, k = 0; j < h; j++, k += st) {
          const c = this.cos[k], q = -this.sin[k], a = i + j, b = a + h, x = re[b] * c - im[b] * q, y = re[b] * q + im[b] * c;
          re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
        }
    }
  }
  /* один шаг: 256 новых отсчётов */
  frame() {
    const { N, H, K, re, im, w } = this;
    for (let i = 0; i < N; i++) { re[i] = this.in[i] * w[i]; im[i] = 0; }
    this.fft(re, im);
    if (this.n && this.n % this.L === 0) { this.mn.set(this.mt); this.mt.set(this.S); }
    let talk = 0;
    for (let k = 0; k < K; k++) {
      const P = re[k] * re[k] + im[k] * im[k] + 1e-12;
      const S = (this.S[k] = this.n ? 0.85 * this.S[k] + 0.15 * P : P);
      if (S < this.mt[k]) this.mt[k] = S;
      if (S < this.mn[k]) this.mn[k] = S;
      /* голос здесь есть, если сейчас намного громче, чем бывает в самые тихие моменты */
      const v = (this.sp[k] = 0.8 * this.sp[k] + (S > 5 * this.mn[k] ? 0.2 : 0));
      const a = 0.93 + 0.07 * v;
      this.ns[k] = this.n ? Math.min(a * this.ns[k] + (1 - a) * P, 4 * this.mn[k]) : P * 0.3;
      const gm = Math.min(P / (this.ns[k] + 1e-12), 1000);
      const xi = 0.95 * this.pr[k] + 0.05 * Math.max(gm - 1, 0);
      const g = xi / (1 + xi);
      this.pr[k] = g * g * gm;
      this.gg[k] = Math.max(this.floor, g);
      if (k >= this.lo && k <= this.hi) talk += v > 0.5 ? 1 : 0;
    }
    /* между словами: плавно тише, а с началом слова сразу обратно */
    if (talk / (this.hi - this.lo + 1) > 0.12) this.hold = Math.round((0.35 * sampleRate) / H);
    else if (this.hold) this.hold--;
    this.pg += ((this.hold ? 1 : this.pause) - this.pg) * (this.hold ? 0.5 : 0.03);
    for (let k = 0; k < K; k++) {
      const a = this.gg[k ? k - 1 : 0], b = this.gg[k < K - 1 ? k + 1 : k];
      const t = 0.25 * a + 0.5 * this.gg[k] + 0.25 * b;
      this.g[k] = t > this.g[k] ? 0.3 * this.g[k] + 0.7 * t : 0.7 * this.g[k] + 0.3 * t;
      const q = this.g[k] * this.pg;
      re[k] *= q; im[k] *= q;
      if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; }
    }
    for (let i = 0; i < N; i++) im[i] = -im[i];
    this.fft(re, im);
    for (let i = 0; i < N; i++) this.out[i] += (re[i] / N) * w[i] * 0.5;
    this.rd.set(this.out.subarray(0, H));
    this.out.copyWithin(0, H); this.out.fill(0, N);
    this.n++;
  }
  process(I, O) {
    const x = I[0][0], y = O[0][0];
    for (let i = 0; i < y.length; i++) {
      y[i] = this.rd[this.pos];
      this.in[this.N - this.H + this.pos] = x ? x[i] : 0;
      if (++this.pos === this.H) { this.pos = 0; this.frame(); this.in.copyWithin(0, this.H); }
    }
    return true;
  }
}
registerProcessor('vx-noise', VxNoise);
`;
const nsCan = () => 'AudioWorkletNode' in window;
/* подключить обработку к звуковой цепочке c */
async function nsNode(c) {
  const u = URL.createObjectURL(new Blob([NSW], { type: 'text/javascript' }));
  try {
    await c.audioWorklet.addModule(u);
  } finally {
    URL.revokeObjectURL(u);
  }
  return new AudioWorkletNode(c, 'vx-noise', {
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: 'explicit',
    processorOptions: NSF[VO.nsl] || NSF.soft
  });
}
/* очистить микрофон от шума. Что-то пошло не так — возвращается сам микрофон с шумоподавлением браузера, а не тишина */
async function micClean(raw) {
  if (!VO.ns || !nsCan()) return raw;
  let c;
  try {
    c = new AudioContext();
    const n = await nsNode(c);
    await Promise.race([c.resume(), new Promise(r => setTimeout(r, 800))]);
    if (c.state !== 'running') throw 0;
    const d = new MediaStreamAudioDestinationNode(c, { channelCount: 1 });
    c.createMediaStreamSource(raw).connect(n).connect(d);
    const tk = d.stream.getAudioTracks()[0],
      st = tk.stop.bind(tk);
    let end = false;
    tk.stop = () => {
      end = true;
      st();
      raw.getAudioTracks().forEach(t => t.stop());
      if (c.state !== 'closed') c.close().catch(() => {});
    };
    /* система усыпила звук (звонок на телефоне, сон ноутбука): будим, а если не вышло, берём микрофон заново */
    c.onstatechange = () => {
      if (end || c.state === 'running') return;
      c.resume().catch(() => {});
      setTimeout(() => {
        if (!end && c.state !== 'running' && ME.raw === raw) voReMic();
      }, 1000);
    };
    return d.stream;
  } catch (e) {
    if (c && c.state !== 'closed') c.close().catch(() => {});
    try {
      await raw.getAudioTracks()[0].applyConstraints({ ...voMicC(), noiseSuppression: true });
    } catch (x) {}
    return raw;
  }
}
/* взять микрофон с выбранными настройками, уже без шума. o — что ещё нужно, например видео для кружка */
async function micGet(o) {
  const s = await navigator.mediaDevices.getUserMedia({ ...o, audio: voMicC() }),
    a = await micClean(new MediaStream(s.getAudioTracks()));
  return new MediaStream([...s.getVideoTracks(), ...a.getAudioTracks()]);
}
