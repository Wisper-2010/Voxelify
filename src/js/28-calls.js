/* ─── Звонки и голосовой чат: соединение с человеком ─── */
/* ================= #Звонки и голосовой чат ================= */
/* У каждого соединения с самого начала четыре линии: микрофон, камера, экран, звук экрана. Включение лишь подменяет дорожку, поэтому посреди звонка ничего не нужно согласовывать заново */
Object.assign(IC, {
  cam: '<rect x="2.500" y="6" width="13" height="12" rx="2.500"/><path d="M15.500 10.500l6-3.500v10l-6-3.500z"/>'
    .replace(/500"/g, '5"')
    .replace(/\.500/g, '.5'),
  camoff:
    '<path d="M3 3l18 18M7 6h6a2.500 2.500 0 0 1 2.500 2.500v5M15.500 10.500l6-3.500v10l-3-1.800M13 18H5a2.500 2.500 0 0 1-2.500-2.500v-7A2.500 2.500 0 0 1 4 6.200"/>'.replace(
      /\.500/g,
      '.5'
    ),
  screen: '<rect x="2.500" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 7.500v6M9 10l3-3 3 3"/>'
    .replace(/500"/g, '5"')
    .replace(/\.500/g, '.5'),
  head: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.500" y="13" width="5" height="8" rx="2"/><rect x="16.500" y="13" width="5" height="8" rx="2"/>'.replace(
    /500"/g,
    '5"'
  ),
  headoff:
    '<path d="M4 14v-2a8 8 0 0 1 12.500-6.600M20 12v2"/><rect x="2.500" y="13" width="5" height="8" rx="2"/><path d="M16.500 15v4a2 2 0 0 0 2 2h1M21.500 17v-2a2 2 0 0 0-2-2M3 3l18 18"/>'
      .replace(/500"/g, '5"')
      .replace(/\.500/g, '.5'),
  mini: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="12" width="7" height="6" rx="1" fill="currentColor"/>'
});
var VO = {
  inp: '',
  out: '',
  cam: '',
  ec: true,
  ns: true,
  nsl: 'soft',
  agc: true,
  ptt: false,
  key: 'KeyV',
  gate: 0,
  vol: 100,
  ring: true,
  kb: { m: 'KeyX', d: 'KeyC', e: 'KeyZ' }
};
try {
  Object.assign(VO, JSON.parse(localStorage.getItem('voxelify-vo') || '{}'));
} catch (e) {}
const voSave = () => {
  try {
    localStorage.setItem('voxelify-vo', JSON.stringify(VO));
  } catch (e) {}
};
const voIce = () => [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  ...(window.VX_TURN ? [].concat(window.VX_TURN) : [])
];
ICE.splice(0, ICE.length, ...voIce());
const voMicC = () => ({
  echoCancellation: VO.ec,
  /* шум убирает своё шумоподавление (файл 71); браузерное включается, только если своё здесь не работает */
  noiseSuppression: VO.ns && !nsCan(),
  autoGainControl: VO.agc,
  ...(VO.inp ? { deviceId: { ideal: VO.inp } } : {})
});
/* играть через выбранные наушники: el — элемент звука или звуковая цепочка */
const voEar = el => {
  if (VO.out && el && el.setSinkId) el.setSinkId(VO.out).catch(() => {});
};
/* свои микрофон, камера и экран, общие для звонка и комнаты */
var ME = { mic: null, cam: null, scr: null, raw: null, mute: false, deaf: false, ptt: false, lv: 0, peers: new Map() };
/* взять микрофон с выбранными настройками */
async function meMic() {
  if (ME.mic && ME.mic.readyState === 'live') return true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: voMicC() });
    ME.raw = s;
    const m = vmMix(await micClean(s));
    ME.st = m;
    ME.mic = m.getAudioTracks()[0];
    ME.mic.onended = () => {
      ME.mic = null;
    };
    meGate();
    meApply();
    return true;
  } catch (e) {
    toast(tr('No access to the microphone. Allow it in the browser settings.'));
    return false;
  }
}
/* отпустить микрофон, камеру и экран */
function meStop() {
  if (meUse()) return;
  for (const s of [ME.st, ME.raw, ME.cam, ME.scr]) if (s) s.getTracks().forEach(t => t.stop());
  clearInterval(ME.gt);
  try {
    ME.gc && ME.gc.close();
  } catch (e) {}
  Object.assign(ME, { mic: null, st: null, raw: null, cam: null, scr: null, mute: false, deaf: false, lv: 0, gc: null });
}
const meUse = () => !!CALL.pc || VC.on || !!(typeof SVV !== 'undefined' && SVV && SVV.ch);
const meOpen = () =>
  !ME.mute &&
  !ME.deaf &&
  (!VO.ptt || ME.ptt) &&
  (VO.ptt || !VO.gate || !ME.gc || ME.gc.state !== 'running' || ME.lv >= VO.gate || Date.now() - (ME.la || 0) < 700);
/* включён ли микрофон прямо сейчас (выключатель, рация, чувствительность). Ниже дополнена 2 раза, все места: node tools/where.js meApply */
function meApply() {
  if (ME.mic) ME.mic.enabled = meOpen();
  for (const p of ME.peers.values()) {
    if (p.au) p.au.muted = ME.deaf;
    if (p.sa) p.sa.muted = ME.deaf;
  }
}
/* молчит, пока голос тише порога. Если счётчик громкости уснул, микрофон остаётся открытым: лучше шум, чем тишина */
function meGate() {
  clearInterval(ME.gt);
  try {
    ME.gc && ME.gc.close();
  } catch (e) {}
  try {
    const c = (ME.gc = new (window.AudioContext || window.webkitAudioContext)()),
      an0 = c.createAnalyser(),
      b = new Uint8Array(4096);
    /* 4096 точек — это около 90 мс, весь промежуток между проверками: начало слова не теряется */
    an0.fftSize = 4096;
    c.resume().catch(() => {});
    c.createMediaStreamSource(ME.raw).connect(an0);
    ME.gt = setInterval(() => {
      an0.getByteTimeDomainData(b);
      /* самый громкий из восьми кусочков */
      let s = 0;
      for (let i = 0; i < b.length; i += 512) {
        let q = 0;
        for (let j = i; j < i + 512; j++) q += Math.abs(b[j] - 128);
        s = Math.max(s, q / 512);
      }
      ME.lv = Math.min(100, Math.round(s * 5));
      if (VO.gate && ME.lv >= VO.gate) ME.la = Date.now();
      const o = meOpen();
      if (ME.mic && ME.mic.enabled !== o) ME.mic.enabled = o;
      meRing('me', o && ME.lv > 6);
      const m = $('volv');
      if (m) m.style.width = ME.lv + '%';
    }, 90);
  } catch (e) {}
}
function meRing(id, on) {
  document.querySelectorAll(`[data-spk="${CSS.escape(id)}"]`).forEach(e => e.classList.toggle('spk', !!on));
}
/* включить или выключить камеру */
async function meCam(on) {
  if (on) {
    try {
      ME.cam = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
          ...(VO.cam ? { deviceId: { ideal: VO.cam } } : {})
        }
      });
    } catch (e) {
      toast(tr('No access to the camera'));
      return false;
    }
    ME.cam.getVideoTracks()[0].onended = () => meCam(false);
  } else {
    if (ME.cam) ME.cam.getTracks().forEach(t => t.stop());
    ME.cam = null;
  }
  svvPut().catch(() => {});
  mePush();
  return true;
}
/* начать или закончить показ экрана */
async function meScr(on) {
  if (on) {
    if (!navigator.mediaDevices.getDisplayMedia) {
      toast(tr('Screen sharing does not work in this browser'));
      return false;
    }
    try {
      ME.scr = await navigator.mediaDevices.getDisplayMedia(
        typeof scrCons === 'function' ? scrCons() : { video: { frameRate: { ideal: 30 } }, audio: true }
      );
    } catch (e) {
      return false;
    }
    ME.scr.getVideoTracks()[0].onended = () => meScr(false);
  } else {
    if (ME.scr) ME.scr.getTracks().forEach(t => t.stop());
    ME.scr = null;
  }
  svvPut().catch(() => {});
  mePush();
  return true;
}
/* раздать мои дорожки всем собеседникам */
const meTracks = () =>
  [
    ME.mic,
    ME.cam && ME.cam.getVideoTracks()[0],
    ME.scr && ME.scr.getVideoTracks()[0],
    (ME.scr && ME.scr.getAudioTracks()[0]) || muTk()
  ].map(t => t || null);
/* моё состояние для других: микрофон, камера, экран */
const meState = () => ({ t: 's', m: ME.mute, d: ME.deaf, c: !!ME.cam, s: !!ME.scr, mu: !!muTk(), h: !!ME.hand, r: rcCan() });
/* сообщить его всем. Ниже дополнена 2 раза, все места: node tools/where.js mePush */
function mePush() {
  const T4 = meTracks();
  for (const p of ME.peers.values()) {
    p.tx.forEach((t, i) => {
      if (t && t.sender.track !== T4[i]) t.sender.replaceTrack(T4[i]).catch(() => {});
    });
    rpSend(p, meState());
  }
  meApply();
  callDraw();
  vcUI();
  if (T) togRoomDraw();
}
/* отправить сообщение одному собеседнику напрямую */
function rpSend(p, m) {
  try {
    if (p.dc && p.dc.readyState === 'open') p.dc.send(JSON.stringify(m));
  } catch (e) {}
}
/* один собеседник */
function rpNew(id, send, hooks) {
  const pc = new RTCPeerConnection({ iceServers: voIce(), bundlePolicy: 'max-bundle' }),
    p = {
      id,
      pc,
      tx: [],
      q: [],
      st: {},
      vol: 100,
      ms: [new MediaStream(), new MediaStream(), new MediaStream(), new MediaStream()],
      hooks: hooks || {}
    };
  ME.peers.set(id, p);
  try {
    const v = JSON.parse(localStorage.getItem('voxelify-vols') || '{}')[id];
    if (v != null) p.vol = v;
  } catch (e) {}
  p.dc = pc.createDataChannel('vx', { negotiated: true, id: 7 });
  p.dc.onopen = () => rpSend(p, meState());
  p.dc.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (m.t === 's') {
      p.st = { m: !!m.m, d: !!m.d, c: !!m.c, s: !!m.s, mu: !!m.mu, h: !!m.h, r: !!m.r };
      callDraw();
      vcUI();
      if (T) togRoomDraw();
    } else if (m.t === 'lh') {
      if (typeof svHandLow === 'function') svHandLow(p);
    } else if (m.t === 'vt') {
      if (typeof vgMsg === 'function') vgMsg(p, m);
    } else if (m.t === 'pt') {
      if (typeof ptMsg === 'function') ptMsg(p, m);
    } else if (m.t === 'rc') {
      rcMsg(p, m);
    } else if (m.t === 'muq' || m.t === 'mua') muMsg(p, m);
    else pnMsg(m, p.dc, { vol: () => (p.lm ? 0 : Math.min(1, p.vol / 100)) });
  };
  pc.onicecandidate = e => {
    if (e.candidate) send({ ice: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate });
  };
  pc.ontrack = e => {
    const i = pc.getTransceivers().indexOf(e.transceiver);
    if (i < 0 || i > 3) return;
    const s = p.ms[i];
    s.getTracks().forEach(t => s.removeTrack(t));
    s.addTrack(e.track);
    if (i === 0 || i === 3) {
      const k = i ? 'sa' : 'au';
      if (!p[k]) {
        p[k] = new Audio();
        p[k].autoplay = true;
        p[k].playsInline = true;
      }
      p[k].srcObject = s;
      p[k].muted = ME.deaf;
      p[k].volume = p.vol / 100;
      voEar(p[k]);
      p[k].play().catch(() => {});
      if (!i) rpMeter(p);
    }
    callDraw();
  };
  pc.onconnectionstatechange = () => {
    const s = pc.connectionState;
    if (s === 'connected') {
      clearTimeout(p.lost);
      p.up = true;
      p.hooks.up && p.hooks.up();
    } else if (s === 'disconnected' || s === 'failed') {
      if (p.hooks.weak) p.hooks.weak();
      clearTimeout(p.lost);
      if (p.first) rpRestart(p, send);
      p.lost = setTimeout(
        () => {
          if (pc.connectionState !== 'connected') p.hooks.dead && p.hooks.dead();
        },
        p.up ? 16000 : 9000
      );
    }
  };
  p.send = send;
  return p;
}
/* кто сейчас говорит: зелёный обод у аватара */
function rpMeter(p) {
  try {
    if (!p.mc) {
      p.mc = new (window.AudioContext || window.webkitAudioContext)();
      p.man = p.mc.createAnalyser();
      p.man.fftSize = 512;
    }
    p.mc.createMediaStreamSource(p.ms[0]).connect(p.man);
    clearInterval(p.mt);
    const b = new Uint8Array(512);
    p.mt = setInterval(() => {
      p.man.getByteTimeDomainData(b);
      let s = 0;
      for (const v of b) s += Math.abs(v - 128);
      {
        const k = s / b.length > 1.1;
        if (k) MU.lastSpk = Date.now();
        meRing(p.id, k);
      }
    }, 110);
  } catch (e) {}
}
/* предложить соединение */
async function rpOffer(p) {
  p.first = true;
  const T4 = meTracks();
  ['audio', 'video', 'video', 'audio'].forEach((k, i) => {
    p.tx[i] = p.pc.addTransceiver(T4[i] || k, { direction: 'sendrecv' });
  });
  await p.pc.setLocalDescription(await p.pc.createOffer());
  return sdpOf(p.pc.localDescription);
}
/* ответить на предложение */
async function rpAnswer(p, offer) {
  await p.pc.setRemoteDescription(offer);
  p.tx = p.pc.getTransceivers().slice(0, 4);
  const T4 = meTracks();
  for (let i = 0; i < p.tx.length; i++) {
    p.tx[i].direction = 'sendrecv';
    if (T4[i]) await p.tx[i].sender.replaceTrack(T4[i]).catch(() => {});
  }
  await p.pc.setLocalDescription(await p.pc.createAnswer());
  rpFlush(p);
  return sdpOf(p.pc.localDescription);
}
function rpFlush(p) {
  p.q.splice(0).forEach(c => p.pc.addIceCandidate(c).catch(() => {}));
}
/* пришли данные для соединения */
async function rpSig(p, d) {
  if (!d) return;
  if (d.ice) {
    p.pc.remoteDescription ? p.pc.addIceCandidate(d.ice).catch(() => {}) : p.q.push(d.ice);
  } else if (d.sdp) {
    if (d.sdp.type === 'offer') {
      if (p.pc.signalingState !== 'stable') return;
      p.send({ sdp: await rpAnswer(p, d.sdp) });
    } else if (p.pc.signalingState === 'have-local-offer') {
      await p.pc.setRemoteDescription(d.sdp);
      rpFlush(p);
    }
  }
}
/* связь пропала: пробуем соединиться заново */
async function rpRestart(p) {
  if (p.rs && Date.now() - p.rs < 5000) return;
  p.rs = Date.now();
  try {
    await p.pc.setLocalDescription(await p.pc.createOffer({ iceRestart: true }));
    p.send({ sdp: sdpOf(p.pc.localDescription) });
  } catch (e) {}
}
/* закрыть соединение */
function rpClose(p) {
  if (!p) return;
  ME.peers.delete(p.id);
  clearInterval(p.mt);
  clearTimeout(p.lost);
  try {
    p.mc && p.mc.close();
  } catch (e) {}
  for (const k of ['au', 'sa'])
    if (p[k]) {
      p[k].pause();
      p[k].srcObject = null;
    }
  p.pc.onconnectionstatechange = null;
  try {
    p.pc.close();
  } catch (e) {}
}
/* громкость одного человека */
function rpVol(p, v) {
  p.vol = v;
  for (const k of ['au', 'sa']) if (p[k]) p[k].volume = Math.max(0, Math.min(1, v / 100));
  try {
    const o = JSON.parse(localStorage.getItem('voxelify-vols') || '{}');
    o[p.id] = v;
    localStorage.setItem('voxelify-vols', JSON.stringify(o));
  } catch (e) {}
}
setInterval(async () => {
  for (const p of ME.peers.values()) {
    try {
      const s = await p.pc.getStats();
      let r = null,
        lost = 0,
        got = 0;
      s.forEach(x => {
        if (x.type === 'candidate-pair' && x.state === 'succeeded' && x.nominated && x.currentRoundTripTime != null)
          r = x.currentRoundTripTime;
        if (x.type === 'inbound-rtp' && x.kind === 'audio') {
          lost += x.packetsLost || 0;
          got += x.packetsReceived || 0;
        }
      });
      p.ping = r == null ? null : Math.round(r * 1000);
      p.loss = got > 50 ? lost / (lost + got) : 0;
      const e = document.querySelector(`[data-ping="${CSS.escape(p.id)}"]`);
      if (e) {
        e.textContent = p.ping == null ? '' : p.ping + ' ms';
        e.className = 'cping ' + (p.ping > 300 || p.loss > 0.08 ? 'bad' : p.ping > 140 || p.loss > 0.03 ? 'mid' : 'ok');
      }
    } catch (e) {}
  }
}, 2000);
/* рация: говорить, пока нажато */
addEventListener('keydown', e => {
  if (VO.ptt && meUse() && e.code === VO.key && !e.repeat && !(e.target.closest && e.target.closest('input,textarea'))) {
    ME.ptt = true;
    meApply();
  }
});
addEventListener('keyup', e => {
  if (e.code === VO.key && ME.ptt) {
    ME.ptt = false;
    meApply();
  }
});
addEventListener('blur', () => {
  if (ME.ptt) {
    ME.ptt = false;
    meApply();
  }
});

/* #звонки один на один. База передаёт предложение, ответ и адреса; всё ждёт, пока появится запись о звонке */
Object.assign(CALL, { p: null, buf: [], ready: false, min: false, full: false, vid: false });
const callRef = () => FB.db.collection('calls').doc(CALL.id);
/* записать состояние звонка в облако */
function callSend(d) {
  if (!CALL.id) return;
  if (!CALL.ready) {
    CALL.buf.push(d);
    return;
  }
  const o = d.ice ? { from: myUid(), c: d.ice } : { from: myUid(), s: { type: d.sdp.type, sdp: d.sdp.sdp } };
  callRef()
    .collection('ice')
    .add(o)
    .catch(() => {});
}
/* следить за звонком в облаке */
function callListen() {
  const id = CALL.id;
  CALL.ready = true;
  CALL.buf.splice(0).forEach(callSend);
  CALL.unsub.push(
    callRef()
      .collection('ice')
      .where('from', '==', CALL.peer)
      .onSnapshot(
        s => {
          s.docs.forEach(d => {
            if (CALL.id !== id || CALL.seen.has(d.id) || !CALL.p) return;
            CALL.seen.add(d.id);
            const x = d.data();
            rpSig(CALL.p, x.c ? { ice: x.c } : x.s ? { sdp: x.s } : null).catch(() => {});
          });
        },
        () => {}
      )
  );
}
function callPc() {
  const p = rpNew(CALL.peer, callSend, {
    up: () => {
      if (CALL.st !== 'live') {
        CALL.t0 = CALL.t0 || Date.now();
        ringOff();
        callSt('live');
      } else callSt('live');
    },
    weak: () => {
      if (CALL.st === 'live') {
        const s = $('clst');
        if (s) s.textContent = tr('Reconnecting…');
      }
    },
    dead: () => {
      toast(tr('The call could not connect. Some networks block direct connections.'));
      callEnd();
    }
  });
  CALL.p = p;
  CALL.pc = p.pc;
  return p;
}
async function callMic() {
  const ok = await meMic();
  CALL.stream = ok ? ME.st : null;
  return ok;
}
/* позвонить другу. Ниже дополнена 2 раза, все места: node tools/where.js callStart */
async function callStart(to, video) {
  const u = myUid();
  if (!u || !to) return;
  if (CALL.id) {
    toast(tr('You are already in a call'));
    return;
  }
  if (frState(to) !== 'ok') {
    toast(tr('You can only call friends'));
    return;
  }
  if (!FB || !FB.auth.currentUser) {
    toast(tr('Sign in with Google or e-mail first'));
    return;
  }
  CALL.id = 'wait';
  CALL.peer = to;
  CALL.dir = 'out';
  CALL.mute = false;
  CALL.t0 = 0;
  CALL.vid = !!video;
  CALL.min = false;
  callUI('out');
  if (!(await meMic())) {
    callReset();
    hideAnim($('callui'));
    return;
  }
  if (video) await meCam(true);
  if (CALL.id !== 'wait') {
    meStop();
    return;
  }
  CALL.id = u.slice(0, 6) + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  CALL.ready = false;
  CALL.buf = [];
  const p = callPc(),
    id = CALL.id,
    ref = callRef();
  try {
    const o = await rpOffer(p);
    await ref.set({ from: u, to, u: [u, to], st: 'ring', at: Date.now(), offer: { type: o.type, sdp: o.sdp }, v: video ? 1 : 0 });
  } catch (e) {
    toast(tr('Not allowed.'));
    callReset();
    hideAnim($('callui'));
    return;
  }
  if (CALL.id !== id) return;
  callListen();
  ringOn('out');
  CALL.unsub.push(
    ref.onSnapshot(
      async s => {
        const c = s.exists ? s.data() : null;
        if (!c || CALL.id !== id || !CALL.p) return;
        if (c.answer && !p.pc.remoteDescription) {
          callSt('conn');
          ringOff();
          try {
            await p.pc.setRemoteDescription(c.answer);
            rpFlush(p);
          } catch (e) {}
        }
        if (c.st === 'no') {
          toast(tr('The call was declined'));
          callEnd(true);
        } else if (c.st === 'busy') {
          toast(tr('The person is in another call'));
          callEnd(true);
        } else if (c.st === 'end') callEnd(true);
      },
      () => {}
    )
  );
  CALL.noAns = setTimeout(() => {
    if (CALL.st === 'out' && CALL.id === id) {
      toast(tr('No answer'));
      callEnd();
    }
  }, 40000);
}
async function callIncoming(id, c) {
  if (CALL.id) {
    if (CALL.id !== id)
      FB.db
        .collection('calls')
        .doc(id)
        .update({ st: 'busy' })
        .catch(() => {});
    return;
  }
  CALL.id = id;
  CALL.peer = c.from;
  CALL.dir = 'in';
  CALL.offer = c.offer;
  CALL.vid = !!c.v;
  CALL.mute = false;
  CALL.t0 = 0;
  CALL.min = false;
  CALL.unsub.push(
    FB.db
      .collection('calls')
      .doc(id)
      .onSnapshot(
        s => {
          const d = s.exists ? s.data() : null;
          if (CALL.id === id && (!d || d.st === 'end' || d.st === 'miss')) callEnd(true);
        },
        () => {}
      )
  );
  await callUI('in');
  if (CALL.id !== id) return;
  if (VO.ring) ringOn('in');
  if (!ntQuiet() && 'Notification' in window && Notification.permission === 'granted' && document.hidden)
    try {
      const d = (await userGet(CALL.peer)) || {};
      new Notification('Voxelify', {
        body: tr('Incoming call') + ': ' + (d.name || d.handle || ''),
        icon: 'icon-192.png',
        tag: 'vxcall'
      }).onclick = () => focus();
    } catch (e) {}
}
callAnswer = async function (video) {
  if (CALL.dir !== 'in' || !CALL.id || CALL.p) return;
  const id = CALL.id;
  ringOff();
  callSt('conn');
  if (!(await meMic())) {
    callDecline();
    return;
  }
  if (video === true) await meCam(true);
  if (CALL.id !== id) {
    meStop();
    return;
  }
  CALL.ready = false;
  CALL.buf = [];
  const p = callPc();
  try {
    const ans = await rpAnswer(p, CALL.offer);
    await callRef().update({ st: 'ok', answer: { type: ans.type, sdp: ans.sdp } });
    callListen();
  } catch (e) {
    toast(tr('The call could not connect. Some networks block direct connections.'));
    callEnd();
  }
};
/* всё вернуть, как было до звонка */
function callReset() {
  ringOff();
  clearTimeout(CALL.noAns);
  clearInterval(CALL.tm);
  CALL.unsub.forEach(f => {
    try {
      f();
    } catch (e) {}
  });
  CALL.unsub = [];
  const p = CALL.p;
  Object.assign(CALL, {
    id: '',
    pc: null,
    p: null,
    stream: null,
    dir: '',
    offer: null,
    seen: new Set(),
    buf: [],
    ready: false,
    t0: 0,
    min: false,
    full: false
  });
  rpClose(p);
  meStop();
  $('callui').classList.remove('min');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
/* положить трубку */
async function callEnd(remote) {
  const id = CALL.id,
    live = CALL.st === 'live' && CALL.t0,
    dur = live ? Math.round((Date.now() - CALL.t0) / 1000) : 0,
    dir = CALL.dir,
    peer = CALL.peer,
    st = CALL.st;
  if (id && id !== 'wait' && !remote)
    FB.db
      .collection('calls')
      .doc(id)
      .update({ st: st === 'out' ? 'miss' : 'end' })
      .catch(() => {});
  callReset();
  callSt('end');
  setTimeout(() => {
    if (!CALL.id) hideAnim($('callui'));
  }, 900);
  if (dir === 'out' && id && id !== 'wait') {
    const cid = pairId(myUid(), peer),
      was = SOC.open;
    SOC.open = cid;
    await msgSend({ call: live ? String(dur) : 'miss' });
    SOC.open = was;
  }
}
/* отклонить */
function callDecline() {
  if (CALL.id && CALL.id !== 'wait')
    callRef()
      .update({ st: 'no' })
      .catch(() => {});
  callReset();
  hideAnim($('callui'));
}
addEventListener('pagehide', () => {
  if (CALL.id && CALL.id !== 'wait' && FB)
    try {
      callRef().update({ st: CALL.st === 'out' ? 'miss' : 'end' });
    } catch (e) {}
});
/* окно звонка */
document.querySelector('#callui .clin').innerHTML =
  `<div class="cltop"><span class="cping" id="clpg"></span><span class="clgap"></span><button class="g" id="clset" aria-label="${esc(tr('Voice settings'))}">${ico('gear')}</button><button class="g" id="clfs" aria-label="${esc(tr('Full screen'))}">${ico('max')}</button><button class="g" id="clmin" aria-label="${esc(tr('Minimize'))}">${ico('mini')}</button></div><div class="clstage" id="clstage"><div class="clwho"><div id="clav"></div><b id="clname"></b><small id="clst"></small><span class="clico" id="clico"></span></div><div class="clvids" id="clvids"></div></div><div class="clvol" id="clvolw" hidden>${ico('vol')}<input type="range" id="clvol" min="0" max="100" step="1" aria-label="${esc(tr('Volume'))}"></div><div class="clbtns" id="clbtns"></div>`;
const clB = (id, i, l, c) =>
  `<button class="clb${c || ''}" id="${id}" aria-label="${esc(tr(l))}" title="${esc(tr(l))}">${ico(i)}</button>`;
function callSt(st) {
  CALL.st = st;
  clearInterval(CALL.tm);
  callDraw();
  const s = $('clst');
  if (st === 'live') {
    const f = () => {
      if (CALL.t0) s.textContent = fmt((Date.now() - CALL.t0) / 1000);
    };
    f();
    CALL.tm = setInterval(f, 1000);
  } else
    s.textContent = tr(
      { out: 'Calling…', in: CALL.vid ? 'Incoming video call' : 'Incoming call', conn: 'Connecting…', end: 'Call ended' }[st] ||
        ''
    );
}
async function callUI(st) {
  const ui = $('callui');
  showAnim(ui);
  ui.classList.remove('min');
  const d = (await userGet(CALL.peer)) || {};
  $('clav').innerHTML =
    `<span class="clspk" data-spk="${esc(CALL.peer)}">${avHtml({ name: d.name || d.handle, col: d.col, av: d.av }, 104)}</span>`;
  $('clname').textContent = d.name || '@' + (d.handle || '');
  callSt(st);
}
/* окно звонка: видео, люди, кнопки. Ниже дополнена 3 раза, все места: node tools/where.js callDraw */
function callDraw() {
  const st = CALL.st,
    B = $('clbtns');
  if (!B) return;
  const p = CALL.p,
    s = p ? p.st : {},
    live = st === 'live' || st === 'conn' || st === 'out';
  const key = [st, ME.mute, ME.deaf, !!ME.ear, !!ME.cam, !!ME.scr, CALL.min].join();
  if (B._k !== key) {
    B._k = key;
    B.innerHTML =
      st === 'in'
        ? clB('clok', 'phone', 'Answer', ' ok') +
          clB('clokv', 'cam', 'Answer with video', ' ok') +
          clB('clend', 'phoneoff', 'Decline', ' end')
        : st === 'end'
          ? ''
          : clB(
              'clmute',
              ME.mute ? 'micoff' : 'mic',
              ME.mute ? 'Turn on my microphone' : 'Turn off my microphone',
              ME.mute ? ' on' : ''
            ) +
            clB(
              'cldeaf',
              ME.deaf ? 'headoff' : 'head',
              ME.deaf ? 'Unmute everyone for me' : 'Mute everyone for me',
              ME.deaf ? ' on' : ''
            ) +
            clB(
              'clear',
              ME.ear ? 'earplug' : 'ear',
              ME.ear ? 'Take out the earplugs' : 'Earplugs: you hear no one, they still hear you',
              ME.ear ? ' on' : ''
            ) +
            clB('clcam', ME.cam ? 'cam' : 'camoff', ME.cam ? 'Turn the camera off' : 'Turn the camera on', ME.cam ? ' act' : '') +
            (navigator.mediaDevices
              ? clB('clscr', 'screen', ME.scr ? 'Stop sharing' : 'Share the screen', ME.scr ? ' act' : '')
              : '') +
            clB('clpad', 'pad', 'Soundpad') +
            clB('clend', 'phoneoff', 'End the call', ' end');
  }
  $('clpg').dataset.ping = CALL.peer || '';
  $('clvolw').hidden = st !== 'live';
  if (p && document.activeElement !== $('clvol')) $('clvol').value = p.vol;
  $('clico').innerHTML = p && st === 'live' ? (s.m ? ico('micoff') : '') + (s.d ? ico('headoff') : '') : '';
  const V = $('clvids'),
    want = [];
  if (p) {
    if (s.c) want.push(['rc', p.ms[1], false]);
    if (s.s) want.push(['rs', p.ms[2], false]);
  }
  if (live && ME.scr) want.push(['ls', ME.scr, true]);
  if (live && ME.cam) want.push(['lc', ME.cam, true]);
  const k2 = want.map(w => w[0]).join();
  if (V._k !== k2) {
    V._k = k2;
    V.innerHTML = '';
    for (const [k, ms, mine] of want) {
      const v = document.createElement('video');
      v.autoplay = true;
      v.playsInline = true;
      v.muted = true;
      v.className = 'clv ' + k + (k === 'lc' ? ' mir' : '');
      v.dataset.v = k;
      v.srcObject = ms;
      V.appendChild(v);
      v.play().catch(() => {});
    }
  } else
    for (const v of V.children) {
      const w = want.find(x => x[0] === v.dataset.v);
      if (w && v.srcObject !== w[1]) v.srcObject = w[1];
    }
  $('clstage').classList.toggle('vid', want.some(w => w[0][0] === 'r') || want.length > 0);
  $('callui').classList.toggle('min', !!CALL.min && !!CALL.id);
}
$('callui').addEventListener('click', e => {
  const b = e.target.closest('button'),
    id = b && b.id;
  if (CALL.min && !b) {
    CALL.min = false;
    callDraw();
    return;
  }
  const v = e.target.closest('.clv');
  if (v) {
    [...$('clvids').children].forEach(x => x.classList.toggle('big', x === v && !v.classList.contains('big')));
    return;
  }
  if (!id) return;
  if (id === 'clok') callAnswer();
  else if (id === 'clokv') callAnswer(true);
  else if (id === 'clend') {
    CALL.dir === 'in' && CALL.st === 'in' ? callDecline() : callEnd();
  } else if (id === 'clmute') {
    ME.mute = !ME.mute;
    if (!ME.mute) ME.deaf = false;
    CALL.mute = ME.mute;
    mePush();
  } else if (id === 'cldeaf') {
    ME.deaf = !ME.deaf;
    mePush();
  } else if (id === 'clcam') meCam(!ME.cam);
  else if (id === 'clscr') meScr(!ME.scr);
  else if (id === 'clpad') padPop(b, pnLinks.me);
  else if (id === 'clset') voOpen();
  else if (id === 'clmin') {
    CALL.min = !CALL.min;
    callDraw();
  } else if (id === 'clfs') {
    document.fullscreenElement
      ? document.exitFullscreen()
      : $('callui').requestFullscreen &&
        $('callui')
          .requestFullscreen()
          .catch(() => {});
  }
});
$('clvol').oninput = e => {
  if (CALL.p) rpVol(CALL.p, +e.target.value);
};
/* кнопка видеозвонка в чатах */
$('chcall').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="chvid" hidden aria-label="${esc(tr('Video call'))}">${ico('cam')}</button>`
);
$('chvid').onclick = () => {
  if (SOC.open) callStart(pairOther(SOC.open, myUid()), true);
};
$('chcall').onclick = () => {
  if (SOC.open) callStart(pairOther(SOC.open, myUid()));
};
new MutationObserver(() => {
  $('chvid').hidden = $('chcall').hidden;
}).observe($('chcall'), { attributes: true, attributeFilter: ['hidden'] });

/* #настройки голоса */
vxDlg('vod', 'Voice settings', '');
/* открыть настройки голоса */
async function voOpen() {
  showAnim($('vod'));
  await voDraw();
}
/* настройки голоса. Ниже дополнена 4 раза, все места: node tools/where.js voDraw */
async function voDraw() {
  let d = [];
  try {
    d = await navigator.mediaDevices.enumerateDevices();
  } catch (e) {}
  const sel = (id, k, cur, t) => {
    const l = d.filter(x => x.kind === k && x.deviceId && x.label);
    return `<label class="fld"><span>${esc(tr(t))}</span><select id="${id}" class="num txt"><option value="">${esc(tr('System default'))}</option>${l.map(x => `<option value="${esc(x.deviceId)}"${x.deviceId === cur ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>`;
  };
  $('vodb').innerHTML =
    sel('vomi', 'audioinput', VO.inp, 'Microphone') +
    ('setSinkId' in HTMLMediaElement.prototype ? sel('vomo', 'audiooutput', VO.out, 'Headphones') : '') +
    sel('vomc', 'videoinput', VO.cam, 'Camera') +
    `<div class="volm"><i id="volv"></i><u id="volg" style="left:${VO.gate}%"${VO.gate ? '' : ' hidden'}></u></div>${vxRg('vog', 'Voice activation', 0, 40, 1, VO.gate)}<div class="adcg">${vxSw('voptt', VO.ptt, 'Push to talk')}${vxSw('voec', VO.ec, 'Echo cancellation')}${vxSw('voagc', VO.agc, 'Automatic volume')}${vxSw('voring', VO.ring, 'Ringtone of incoming calls')}</div><div class="fld"><span>${esc(tr('Noise suppression'))}</span><div class="seg" id="vons">${NSL.map(([k, n]) => `<button data-ns="${k}" class="${k === (VO.ns ? VO.nsl : '') ? 'on' : ''}">${esc(tr(n))}</button>`).join('')}</div></div>${VO.ptt ? `<div class="rb"><button class="tg" id="vokey">${esc(trf('Key: {k}', { k: kbName(VO.key) }))}</button></div>` : ''}${kbHtml()}<div class="rb wrap">${meUse() ? '' : `<button class="tg" id="votest">${esc(tr(VO._t ? 'Stop the test' : 'Test the microphone'))}</button>`}${'Notification' in window && Notification.permission === 'default' ? `<button class="tg" id="vonot">${esc(tr('Notify about calls'))}</button>` : ''}</div>`;
  $('vogv').textContent = VO.gate || tr('Off');
}
/* взять микрофон заново после смены настроек */
async function voReMic() {
  if (!ME.mic) return;
  const old = [ME.st, ME.raw];
  ME.mic = null;
  if (await meMic()) {
    mePush();
    old.forEach(s => s && s.getTracks().forEach(t => t.stop()));
  }
}
$('vodb').addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'vomi') {
    micSet(t.value, t.selectedOptions[0].textContent);
  } else if (t.id === 'vomo') {
    earSet(t.value, t.selectedOptions[0].textContent);
  } else if (t.id === 'vomc') {
    VO.cam = t.value;
    voSave();
    if (ME.cam) {
      await meCam(false);
      await meCam(true);
    }
  }
});
$('vodb').addEventListener('input', e => {
  if (e.target.id === 'vog') {
    VO.gate = +e.target.value;
    voSave();
    $('vogv').textContent = VO.gate || tr('Off');
    $('volg').style.left = VO.gate + '%';
    $('volg').hidden = !VO.gate;
    meApply();
  }
});
$('vodb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.ns !== undefined) {
    VO.ns = !!b.dataset.ns;
    if (VO.ns) VO.nsl = b.dataset.ns;
    voSave();
    await voReMic();
    voDraw();
    return;
  }
  const K = { voec: 'ec', voagc: 'agc' };
  if (K[b.id]) {
    VO[K[b.id]] = !VO[K[b.id]];
    voSave();
    await voReMic();
    voDraw();
  } else if (b.id === 'voptt') {
    VO.ptt = !VO.ptt;
    voSave();
    meApply();
    voDraw();
  } else if (b.id === 'voring') {
    VO.ring = !VO.ring;
    voSave();
    voDraw();
  } else if (b.id === 'vokey') {
    b.textContent = tr('Press a key');
    addEventListener(
      'keydown',
      k => {
        k.preventDefault();
        k.stopPropagation();
        VO.key = k.code;
        voSave();
        voDraw();
      },
      { once: true, capture: true }
    );
  } else if (b.id === 'vonot') Notification.requestPermission().then(voDraw);
  else if (b.id === 'votest') {
    if (meUse()) return;
    if (VO._t) {
      VO._t.pause();
      VO._t.srcObject = null;
      VO._t = null;
      meStop();
      voDraw();
    } else if (await meMic()) {
      VO._t = new Audio();
      /* слышно то же, что услышат друзья: после шумоподавления и порога */
      VO._t.srcObject = ME.st;
      voEar(VO._t);
      VO._t.play().catch(() => {});
      voDraw();
    }
  }
});
$('vod').addEventListener('vxclose', () => {
  if (VO._t) {
    VO._t.pause();
    VO._t.srcObject = null;
    VO._t = null;
    meStop();
  }
});

/* #голосовой чат комнаты на том же движке: камера и экран для всех */
function vcPc(id) {
  const p = rpNew(id, d => vcSig(id, d), {
    up: () => vcUI(),
    dead: () => {
      vcDrop(id);
      if (VC.on && VC.ids.has(id) && togMyId() < id)
        setTimeout(() => {
          if (VC.on && VC.ids.has(id) && !VC.pcs.has(id)) vcCall(id);
        }, 2500);
    }
  });
  VC.pcs.set(id, p);
  return p;
}
async function vcCall(id) {
  if (VC.pcs.has(id)) return;
  const p = vcPc(id);
  try {
    vcSig(id, { sdp: await rpOffer(p), n: 1 });
  } catch (e) {
    vcDrop(id);
  }
}
async function vcIn(from, d) {
  if (!VC.on || !d) return;
  let p = VC.pcs.get(from);
  try {
    if (d.sdp && d.sdp.type === 'offer' && (!p || d.n || p.pc.connectionState === 'closed')) {
      if (p) vcDrop(from);
      p = vcPc(from);
      vcSig(from, { sdp: await rpAnswer(p, d.sdp) });
    } else if (p) await rpSig(p, d);
  } catch (e) {}
}
vcDrop = function (id) {
  const p = VC.pcs.get(id);
  if (p) {
    VC.pcs.delete(id);
    rpClose(p);
  }
  vcUI();
};
/* войти в голосовой чат или выйти */
async function vcToggle() {
  if (!T) return;
  if (VC.on) {
    vcOff();
    return;
  }
  if (CALL.id) {
    toast(tr('You are already in a call'));
    return;
  }
  if (!(await meMic())) return;
  if (!T) {
    meStop();
    return;
  }
  VC.on = true;
  VC.mute = ME.mute;
  VC.ids.add(togMyId());
  vcAnnounce();
  [...VC.ids].forEach(id => {
    if (id !== togMyId() && togMyId() < id) vcCall(id);
  });
  togRoomDraw();
  vcUI();
}
function vcOff(silent) {
  const was = VC.on;
  VC.on = false;
  [...VC.pcs.keys()].forEach(vcDrop);
  if (T) {
    VC.ids.delete(togMyId());
    if (!silent && was) vcAnnounce();
  }
  meStop();
  vcUI();
  if (T) togRoomDraw();
}
function vcMute() {
  if (!VC.on) return;
  ME.mute = !ME.mute;
  VC.mute = ME.mute;
  vcAnnounce();
  mePush();
}
const vcUI45 = vcUI;
vcUI = function () {
  vcUI45();
  const m = $('tgmute');
  if (!m) return;
  let x = $('vcx');
  if (!VC.on) {
    if (x) x.remove();
    return;
  }
  if (!x) {
    m.closest('.rb').insertAdjacentHTML(
      'afterend',
      '<div id="vcx"><div class="rb wrap" id="vcb"></div><div class="vcg" id="vcg"></div></div>'
    );
    x = $('vcx');
  }
  const k = [ME.deaf, !!ME.ear, !!ME.cam, !!ME.scr].join();
  if ($('vcb')._k !== k) {
    $('vcb')._k = k;
    $('vcb').innerHTML =
      `<button class="tg${ME.deaf ? ' on' : ''}" id="vcde">${ico(ME.deaf ? 'headoff' : 'head')}</button><button class="tg${ME.ear ? ' on' : ''}" id="vcea" aria-label="${esc(tr(ME.ear ? 'Take out the earplugs' : 'Earplugs'))}" title="${esc(tr(ME.ear ? 'Take out the earplugs' : 'Earplugs: you hear no one, they still hear you'))}">${ico(ME.ear ? 'earplug' : 'ear')}</button><button class="tg${ME.cam ? ' on' : ''}" id="vcca">${ico(ME.cam ? 'cam' : 'camoff')}</button><button class="tg${ME.scr ? ' on' : ''}" id="vcsc">${ico('screen')}</button><button class="tg" id="vcse">${ico('gear')}</button>`;
  }
  const want = [];
  if (ME.cam) want.push(['me-c', ME.cam, tr('You')]);
  if (ME.scr) want.push(['me-s', ME.scr, tr('You')]);
  for (const [id, p] of VC.pcs) {
    const n = vcName(id);
    if (p.st.c) want.push([id + '-c', p.ms[1], n]);
    if (p.st.s) want.push([id + '-s', p.ms[2], n]);
  }
  const G = $('vcg'),
    kk = want.map(w => w[0]).join();
  if (G._k !== kk) {
    G._k = kk;
    G.innerHTML = '';
    for (const [i, ms, n] of want) {
      const f = document.createElement('figure');
      f.innerHTML = `<video autoplay playsinline muted></video><figcaption>${esc(n)}</figcaption>`;
      f.firstChild.srcObject = ms;
      f.firstChild.muted = true;
      f.onclick = () => f.firstChild.requestFullscreen && f.firstChild.requestFullscreen().catch(() => {});
      G.appendChild(f);
      f.firstChild.play().catch(() => {});
    }
  }
};
const vcName = id => {
  const l = T ? (T.role === 'host' ? togMembers() : T.members || []) : [],
    m = l.find(x => x.id === id);
  return m ? m.p.name : tr('Listener');
};
$('togb').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'vcde') {
    ME.deaf = !ME.deaf;
    mePush();
  } else if (b.id === 'vcca') meCam(!ME.cam);
  else if (b.id === 'vcsc') meScr(!ME.scr);
  else if (b.id === 'vcse') voOpen();
});
/* громкость каждого в комнате и кто говорит */
const togRoomDraw46 = togRoomDraw;
togRoomDraw = function () {
  togRoomDraw46();
  const box = $('tgmem');
  if (!box || !T) return;
  const L = T.role === 'host' ? togMembers() : T.members || [];
  [...box.querySelectorAll('.tgm')].forEach((el, i) => {
    const m = L[i];
    if (!m) return;
    const a0 = el.firstElementChild;
    if (a0) a0.dataset.spk = m.id === togMyId() ? 'me' : m.id;
    const p = VC.pcs.get(m.id);
    if (p)
      el.querySelector('.tgmi').insertAdjacentHTML(
        'beforeend',
        `<input type="range" class="vcv" data-vcv="${esc(m.id)}" min="0" max="100" value="${p.vol}" aria-label="${esc(tr('Volume'))}">`
      );
  });
};
$('togb').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset && t.dataset.vcv) {
    const p = VC.pcs.get(t.dataset.vcv);
    if (p) rpVol(p, +t.value);
  }
});

/* #сообщения: часы — нет интернета, одна галочка — отправлено, две — доставлено, две синие — прочитано */
const ckHtml = m => {
  const id = SOC.open,
    x = id && pairOther(id, myUid()),
    c = SOC.chats[id] || {},
    at = +m.at || 0,
    s = m._p ? 'w' : (+c['r_' + x] || 0) >= at ? 'r' : (+c['d_' + x] || 0) >= at ? 'd' : 's';
  return `<i class="ck ${s}" title="${esc(tr({ w: 'Waiting for the network', s: 'Sent', d: 'Delivered', r: 'Read' }[s]))}"><svg viewBox="0 0 22 14" aria-hidden="true">${s === 'w' ? '<circle cx="11" cy="7" r="5"/><path d="M11 4.500v2.500l1.700 1.500"/>'.replace(/500/g, '5') : s === 's' ? '<path d="M5 7.500l4 4 8-9"/>'.replace(/500/g, '5') : '<path d="M1.500 7.500l4 4 8-9M9.500 9.500l2 2 8-9"/>'.replace(/500/g, '5')}</svg></i>`;
};
const ckDraw = () => {
  const box = $('chm');
  if (!box) return;
  for (const m of SOC.msgs) {
    if (m.from !== myUid()) continue;
    const s = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]>small`);
    if (!s) continue;
    const o = s.querySelector('.ck'),
      h = ckHtml(m);
    if (o) {
      if (!h.includes('class="' + o.className + '"')) o.outerHTML = h;
    } else s.insertAdjacentHTML('beforeend', h);
  }
};
const socUpd46 = socUpd;
socUpd = function () {
  socUpd46();
  ckDraw();
  const u = myUid();
  if (!u || !FB) return;
  for (const [id, c] of Object.entries(SOC.chats)) {
    const l = c.last;
    if (l && l.from !== u && (+c['d_' + u] || 0) < (+l.at || 0)) {
      const v = Math.max(Date.now(), +l.at || 0);
      c['d_' + u] = v;
      FB.db
        .collection('chats')
        .doc(id)
        .update({ ['d_' + u]: v })
        .catch(() => {});
    }
  }
  if (SOC.open && !document.hidden) chatRead(SOC.open);
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && SOC.open) chatRead(SOC.open);
});

/* #сначала самые подробные фоны */
{
  const g = document.querySelector('.seg[data-k="bgtpl"]');
  if (g)
    for (const v of [
      'synth',
      'sakura',
      'rain',
      'snow',
      'space',
      'water',
      'forest',
      'aurora',
      'lava',
      'fire',
      'matrix',
      'custom'
    ]) {
      const b = g.querySelector(`[data-v="${v}"]`);
      if (b) g.appendChild(b);
    }
}

/* #роли */
const hexB = (id, a, b, g) =>
    `<defs><linearGradient id="vxr${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M12 1l9.500 5.500v11L12 23l-9.500-5.500v-11z" fill="url(#vxr${id})" stroke="#fff" stroke-opacity=".55" stroke-width=".9"/><path d="M12 1l9.500 5.500L12 12 2.500 6.500z" fill="#fff" fill-opacity=".2" stroke="none"/>${g}`.replace(
      /(\.5)00/g,
      '$1'
    ),
  hxS = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="2"/>`,
  hxF = d => `<path d="${d}" fill="#fff" stroke="none"/>`;
Object.assign(IC, {
  r_dev: hexB(
    'dev',
    '#00e5ff',
    '#5b2bff',
    hxS('M9 8.5L5.8 12 9 15.500M15 8.500l3.200 3.500-3.200 3.500M13 7.500l-2 9'.replace(/(\.5)00/g, '$1'))
  ),
  r_jrdev: hexB(
    'jr',
    '#7dffb2',
    '#0f9d7a',
    hxS('M9.5 17.500h5M10 15c-2-1.200-3-2.700-3-4.500a5 5 0 0 1 10 0c0 1.800-1 3.300-3 4.500z'.replace(/(\.5)00/g, '$1'))
  ),
  r_hadm: hexB(
    'ha',
    '#ff7a7a',
    '#a1002f',
    hxF('M12 5l2 4.200 4.600.6-3.400 3.200.9 4.600-4.100-2.300-4.100 2.300.9-4.600L5.400 9.800l4.600-.6z')
  ),
  r_adm: hexB(
    'ad',
    '#ff9e6b',
    '#d1225b',
    hxF('M12 5.500l5.500 2v4c0 3.500-2.300 5.800-5.500 7-3.200-1.200-5.500-3.500-5.500-7v-4z')
  ),
  r_hmod: hexB('hm', '#8cc8ff', '#2b4bff', hxS('M5.800 12.300l2.600 2.600 4-5M11.600 14.400l.7.7 5.600-6.600')),
  r_modr: hexB('mo', '#8ff0ff', '#1479d6', hxS('M7.5 12.500l3 3 6-7')),
  r_help: hexB('he', '#ffe27a', '#f08c00', hxS('M9 9.500a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.300v.1')),
  r_prem: hexB('pr', '#ffe9a8', '#c026d3', hxF('M8 7h8l3 4-7 7.500L5 11z')),
  r_vip: hexB('vi', '#fff3b0', '#e08a00', hxF('M5.500 8l3.500 3 3-5 3 5 3.500-3-1.300 8.500H6.800z'))
});
const STAFF = [
    ['dev', 'Developer'],
    ['jrdev', 'Junior developer'],
    ['hadm', 'Head admin'],
    ['adm', 'Admin'],
    ['hmod', 'Head moderator'],
    ['modr', 'Moderator'],
    ['help', 'Helper']
  ],
  VIPS = [
    ['prem', 'Premium'],
    ['vip', 'VIP']
  ],
  ROLEN = Object.fromEntries([...STAFF, ...VIPS]);
for (const [k, n] of [...STAFF, ...VIPS]) SPB['r_' + k] = ['r_' + k, n];
SPB.owner[1] = 'Lead developer';
{
  const o = Object.keys(SPB),
    w = ['owner', ...STAFF.map(x => 'r_' + x[0]), 'admin', 'friend', 'helper', 'r_prem', 'r_vip', 'first', 'verified'];
  const c = { ...SPB };
  for (const k of o) delete SPB[k];
  for (const k of w) if (c[k]) SPB[k] = c[k];
}
const spHas46 = spHas;
spHas = (m, k) =>
  k.startsWith('r_')
    ? m.staff === k.slice(2) || m.vip === k.slice(2)
    : k === 'admin'
      ? m.role === 'admin' && !['adm', 'hadm'].includes(m.staff)
      : spHas46(m, k);
IC.friendb =
  '<defs><radialGradient id="vxfb1" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffd6f2"/><stop offset=".45" stop-color="#ff4fb8"/><stop offset="1" stop-color="#7a1fd0"/></radialGradient><linearGradient id="vxfb2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient><linearGradient id="vxfb3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff4ff"/><stop offset="1" stop-color="#7c5cff"/></linearGradient></defs><circle cx="12" cy="13" r="10.2" fill="#1a0b35" stroke="url(#vxfb3)" stroke-width="1.6"/><circle cx="12" cy="13" r="8.4" fill="none" stroke="url(#vxfb2)" stroke-width=".9" stroke-dasharray="1.6 1.3"/><path d="M12 19.4c-4.4-2.9-6.1-5.3-6.1-7.6 0-1.9 1.4-3.3 3.1-3.3 1.3 0 2.4.8 3 1.9.6-1.1 1.7-1.9 3-1.9 1.7 0 3.1 1.4 3.1 3.3 0 2.3-1.7 4.7-6.1 7.6z" fill="url(#vxfb1)" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/><path d="M8.2 11.2c.4-1 1.3-1.5 2.1-1.4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/><path d="M8.6 4.6l1.3 1.5L12 2.8l2.1 3.3 1.3-1.5.4 3.2H8.2z" fill="url(#vxfb2)" stroke="#7a3a00" stroke-opacity=".5" stroke-width=".4"/><circle cx="12" cy="2.6" r=".7" fill="#fff"/><path d="M20.6 3.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5zM3.2 17.4l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#fff"/>';
for (const k of Object.keys(IC)) if (typeof IC[k] === 'string' && k.startsWith('r_')) IC[k] = IC[k].replace(/(\.\d)00\b/g, '$1');
/* что может каждая роль на этой стороне; то же проверяет база */
const myStaff = () => myMod().staff || '';
var vipOn = m => !!(m && m.vip);
const meLoad46 = meLoad;
meLoad = async function () {
  await meLoad46();
  if (!ADM && ['hmod', 'modr'].includes(myStaff())) {
    ADM = 'mod';
    if (!$('prof').hidden) profDraw();
  }
};
/* модератор и старший модератор: только бан, старшему ещё SCAM. Команду Voxelify трогать нельзя */
function adminHtmlMod(m) {
  if (myUid() === pubUid || m.role === 'owner' || m.role === 'admin' || m.staff) return '';
  return `<h3 class="sgh">${esc(tr('Moderation'))}</h3><div class="admb"><button class="tg danger" data-adm="ban">${esc(tr(m.ban ? 'Unban' : 'Ban'))}</button>${myStaff() === 'hmod' && !m.scam ? '<button class="tg danger" data-adm="scam">SCAM</button>' : ''}</div>`;
}
const canPic46 = canPic;
canPic = function () {
  return canPic46() || vipOn(myMod()) || ['dev', 'hadm'].includes(myStaff());
};
FRAMES.prem = ['Premium', 'prem'];
FRAMES.vip = ['VIP', 'vip'];
const unlocked46 = unlocked;
unlocked = function (kind, k) {
  if (kind === 'frm' && (k === 'prem' || k === 'vip')) return isFounder() || myMod().vip === k || giftHas(myGifts(), 'frm', k);
  return unlocked46(kind, k);
};
const lockHint46 = lockHint;
lockHint = function (kind, k) {
  return kind === 'frm' && (k === 'prem' || k === 'vip')
    ? trf('For the role “{name}”', { name: tr(ROLEN[k]) })
    : lockHint46(kind, k);
};
/* консоль */
const adcCard46 = adcCard;
adcCard = function () {
  adcCard46();
  const x = adcUser(),
    f = $('adcl').querySelector('[data-adc2=friend]');
  if (!x || ADC.ed || ADC.g || !f) return;
  const m = ADC.mod[x.uid] || {},
    self = myUid() === x.uid,
    sel = (id, L, v) =>
      `<select id="${id}" class="num txt"><option value="">${esc(tr('None'))}</option>${L.map(([k, n]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(tr(n))}</option>`).join('')}</select>`;
  const old = $('adcl').querySelector('[data-adc=admin]');
  if (old) old.remove();
  if (!self)
    f.insertAdjacentHTML(
      'beforebegin',
      `<label class="fld"><span>${esc(tr('Role in the team'))}</span>${sel('adcst', STAFF, m.staff || (m.role === 'admin' ? 'adm' : ''))}</label>`
    );
  f.insertAdjacentHTML(
    'beforebegin',
    `<label class="fld"><span>${esc(tr('Status of the listener'))}</span>${sel('adcvi', VIPS, m.vip)}</label>`
  );
};
$('adcl').addEventListener('change', e => {
  const t = e.target,
    uid = ADC.uid;
  if (t.id === 'adcvi') adcRun(() => adcMod(uid, { vip: t.value }));
  else if (t.id === 'adcst') {
    const v = t.value,
      adm = v === 'adm' || v === 'hadm',
      go = () =>
        adcRun(async () => {
          const B = FB.db.batch(),
            A = FB.db.collection('admins').doc(uid),
            o = { staff: v, role: adm ? 'admin' : '', by: myUid(), at: Date.now() };
          if (adm) B.set(A, { by: myUid(), at: Date.now() });
          else B.delete(A);
          B.set(FB.db.collection('mod').doc(uid), o, { merge: true });
          await B.commit();
          ADC.adm = adm;
          ADC.mod[uid] = { ...(ADC.mod[uid] || {}), ...o };
          MOD[uid] = { ...(MOD[uid] || {}), ...o };
        });
    adm
      ? ask(
          'Make this person an administrator? They will be able to ban people and delete profiles and tracks.',
          go,
          'Yes',
          true,
          () => adcCard()
        )
      : go();
  }
});
/* идеи от команды */
vxDlg('idd', 'Ideas', '');
const idCan = () => ADM === 'owner' || ['dev', 'jrdev'].includes(myStaff());
$('hubtog').insertAdjacentHTML(
  'afterend',
  `<button id="hublb">${ico('award')}${esc(tr('Leaderboard'))}<small>${esc(tr('Who listens the most'))}</small></button><button id="hubid" hidden>${ico('spark')}${esc(tr('Ideas'))}<small>${esc(tr('For the team'))}</small></button>`
);
$('hubid').onclick = () => {
  hideAnim($('prof'));
  idOpen();
};
$('iddb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  try {
    if (b.id === 'ids') {
      const v = $('idt').value.trim();
      if (!v) return;
      b.disabled = true;
      await FB.db.collection('ideas').add({ uid: myUid(), text: v.slice(0, 1000), at: Date.now() });
      toast(tr('Message sent'));
      idOpen();
    } else if (b.dataset.idx) {
      await FB.db.collection('ideas').doc(b.dataset.idx).delete();
      idOpen();
    }
  } catch (x) {
    b.disabled = false;
    toast(tr('Not allowed.'));
  }
});

/* #имя значка при наведении */
document.body.insertAdjacentHTML('beforeend', '<div id="btip" role="tooltip"></div>');
{
  let cur = null,
    tm = 0;
  const S = '.rbadge,.vbadge,.ebdg',
    T0 = $('btip'),
    show = b => {
      if (b.title) {
        b.dataset.tip = b.title;
        b.removeAttribute('title');
        b.setAttribute('aria-label', b.dataset.tip);
      }
      const t = b.dataset.tip;
      if (!t) return;
      cur = b;
      T0.textContent = t;
      T0.className = (b.className.match(/\b(owner|admin|friend|first|r_\w+)\b/) || ['', ''])[1];
      const r = b.getBoundingClientRect(),
        w = T0.offsetWidth,
        h = T0.offsetHeight,
        up = r.top - h - 12 > 4;
      T0.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
      T0.style.top = (up ? r.top - h - 10 : r.bottom + 10) + 'px';
      T0.style.setProperty('--ax', r.left + r.width / 2 - T0.offsetLeft + 'px');
      T0.classList.toggle('dn', !up);
      T0.classList.add('on');
    },
    hide = () => {
      cur = null;
      clearTimeout(tm);
      T0.classList.remove('on');
    };
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const b = e.target.closest && e.target.closest(S);
    if (b === cur) return;
    hide();
    if (b) {
      if (b.title) {
        b.dataset.tip = b.title;
        b.removeAttribute('title');
      }
      tm = setTimeout(() => b.isConnected && show(b), 70);
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest(S);
    if (b && !b.closest('button,[data-uid]') && matchMedia('(hover:none)').matches) {
      show(b);
      tm = setTimeout(hide, 2200);
    } else if (cur) hide();
  });
  addEventListener(
    'scroll',
    e => {
      if (cur && e.target && e.target.contains && e.target.contains(cur)) hide();
    },
    true
  );
  addEventListener('pointerout', e => {
    if (cur && e.target.closest && e.target.closest(S) === cur && !(e.relatedTarget && cur.contains(e.relatedTarget))) hide();
  });
}

/* #таблица лидеров: база не даёт времени расти быстрее часов */
vxDlg('lbd', 'Leaderboard', '');
var LB = { tab: 'm', last: -1, pend: 0, C: {}, busy: false };
const lbMon = () => {
    const d = new Date();
    return 'm' + (d.getUTCFullYear() * 100 + d.getUTCMonth() + 1);
  },
  lbK = () => 'voxelify-lbp:' + myUid();
setInterval(() => {
  const s = ls.sec,
    d = s - LB.last;
  LB.last = s;
  if (d > 0 && d <= 70 && myUid()) {
    LB.pend = +libR(lbK(), 0) + d;
    libW(lbK(), Math.round(LB.pend));
  }
}, 30000);
/* отправить моё время в таблицу лидеров */
async function lbPush() {
  const u = myUid();
  if (!u || LB.busy || !cbkCan() || prof.sl === false || prof.lb === false || myMod().ban) return;
  const p = Math.floor(+libR(lbK(), 0));
  if (p < 20) return;
  LB.busy = true;
  try {
    const R = FB.db.collection('lb').doc(u),
      s = await R.get(),
      ts = firebase.firestore.FieldValue.serverTimestamp();
    if (!s.exists) {
      await R.set({ lt: 0, at: ts });
      return;
    }
    const o = s.data(),
      k = lbMon(),
      g = Math.max(0, Math.min(p, Math.floor((Date.now() - (o.at ? o.at.toMillis() : Date.now())) / 1000) - 3));
    if (g < 20) return;
    await R.update({ lt: (+o.lt || 0) + g, [k]: (+o[k] || 0) + g, at: ts });
    libW(lbK(), Math.max(0, p - g));
    LB.C = {};
  } catch (e) {
  } finally {
    LB.busy = false;
  }
}
setInterval(lbPush, 240000);
setTimeout(lbPush, 20000);
const lbT = s => {
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return h ? trf('{h} h {m} min', { h, m }) : trf('{m} min', { m });
};
/* загрузить таблицу лидеров */
async function lbFetch(t) {
  const c = LB.C[t];
  if (c && Date.now() - c.at < 60000) return c.L;
  const D = FB.db;
  let L = [];
  if (t === 'm' || t === 'a') {
    const f = t === 'm' ? lbMon() : 'lt',
      s = await D.collection('lb').orderBy(f, 'desc').limit(50).get();
    L = s.docs.map(d => ({ uid: d.id, v: +d.data()[f] || 0 }));
  } else {
    const s = await D.collection('users').orderBy('fol', 'desc').limit(50).get();
    L = s.docs.map(d => ({ uid: d.id, d: d.data(), v: +d.data().fol || 0 }));
  }
  L = L.filter(x => x.v > 0);
  await Promise.all(
    L.map(async x => {
      if (!x.d) x.d = await userGet(x.uid);
      x.m = await modGet(x.uid);
    })
  );
  L = L.filter(x => x.d && !(x.m || {}).ban && !(x.m || {}).scam);
  LB.C[t] = { L, at: Date.now() };
  return L;
}
/* таблица лидеров */
async function lbDraw() {
  const B = $('lbdb'),
    t = LB.tab,
    head = `<div class="rb wrap">${[
      ['m', 'This month'],
      ['a', 'All time'],
      ['f', 'Followers']
    ]
      .map(([k, n]) => `<button class="tg${t === k ? ' on' : ''}" data-lb="${k}">${esc(tr(n))}</button>`)
      .join('')}</div>`;
  B.innerHTML = head + '<div class="tgwait"><span class="spin"></span></div>';
  let L;
  try {
    if (!FB) await fbInit();
    L = await lbFetch(t);
  } catch (e) {
    if (LB.tab === t)
      B.innerHTML =
        head +
        `<p class="hint">${esc(tr(e && e.code === 'permission-denied' ? 'Not allowed.' : 'Couldn’t reach Google. Check the internet and try again.'))}</p>`;
    return;
  }
  if (LB.tab !== t) return;
  const u = myUid(),
    v = x => (t === 'f' ? nfmt(x.v) : lbT(x.v)),
    P = L.slice(0, 3),
    me = L.findIndex(x => x.uid === u);
  const row = (x, i) => {
    const d = x.d;
    return `<button class="lbr${x.uid === u ? ' me' : ''}" data-uid="${esc(x.uid)}"><em>${i + 1}</em>${avFr({ name: d.name || d.handle, col: d.col, av: d.av, frame: d.frame }, 38)}<span><b>${esc(d.name || d.handle)}${withTag(d, false, () => modTags(x.m))}</b><small>@${esc(d.handle || '')}</small></span><strong>${esc(v(x))}</strong></button>`;
  };
  B.innerHTML =
    head +
    (L.length
      ? `<div class="lbp">${[1, 0, 2]
          .filter(i => P[i])
          .map(i => {
            const d = P[i].d;
            return `<button class="p${i + 1}" data-uid="${esc(P[i].uid)}">${avFr({ name: d.name || d.handle, col: d.col, av: d.av, frame: d.frame }, i ? 54 : 68)}<b>${esc(d.name || d.handle)}</b><small>${esc(v(P[i]))}</small><i>${i + 1}</i></button>`;
          })
          .join('')}</div>${L.slice(3)
          .map((x, i) => row(x, i + 3))
          .join('')}`
      : `<p class="hint">${esc(tr('Nobody here yet. Listen to music, and you will be the first.'))}</p>`) +
    (me >= 0 ? `<p class="hint">${esc(trf('Your place: {n}', { n: me + 1 }))}</p>` : '') +
    (u
      ? vxSw(
          'lbme',
          prof.lb !== false && prof.sl !== false,
          'Show me in the leaderboard',
          'Others see how long you have listened'
        )
      : `<p class="hint">${esc(tr('Sign in to take part.'))}</p>`);
}
$('hublb').onclick = () => {
  hideAnim($('prof'));
  showAnim($('lbd'));
  lbDraw();
};
$('lbdb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.lb) {
    LB.tab = b.dataset.lb;
    lbDraw();
  } else if (b.dataset.uid) {
    vxHide('lbd');
    pubOpen(b.dataset.uid);
  } else if (b.id === 'lbme') {
    const on = prof.lb !== false && prof.sl !== false;
    prof.lb = !on;
    if (!on) prof.sl = true;
    profSave();
    if (on)
      try {
        await FB.db.collection('lb').doc(myUid()).delete();
      } catch (x) {}
    LB.C = {};
    lbDraw();
  }
});

/* #вход через GitHub, Discord, Яндекс. Кнопка есть, только когда сервис настроен (window.VX_AUTH) */
const AUTH3 = () => window.VX_AUTH || {};
Object.assign(IC, {
  github:
    '<path d="M12 1.800a10.300 10.300 0 0 0-3.300 20.100c.5.1.7-.2.7-.5v-1.900c-2.900.6-3.500-1.200-3.500-1.200-.5-1.200-1.100-1.500-1.100-1.500-1-.6.1-.6.1-.6 1 .1 1.600 1 1.600 1 .9 1.600 2.400 1.100 3 .9.1-.7.4-1.100.7-1.400-2.300-.3-4.700-1.100-4.700-5.100 0-1.100.4-2 1-2.800-.1-.2-.4-1.300.1-2.700 0 0 .9-.3 2.800 1a9.800 9.800 0 0 1 5.200 0c1.900-1.300 2.800-1 2.800-1 .5 1.400.2 2.500.1 2.700.6.8 1 1.700 1 2.800 0 4-2.400 4.800-4.700 5.100.4.3.7.9.7 1.900v2.800c0 .3.2.6.7.5A10.300 10.300 0 0 0 12 1.800z" fill="currentColor" stroke="none"/>'.replace(
      /(\.\d)00/g,
      '$1'
    ),
  discord:
    '<path d="M19.300 5.300A16 16 0 0 0 15.200 4l-.5 1a14.600 14.600 0 0 0-5.400 0l-.5-1a16 16 0 0 0-4.100 1.300C2 9.200 1.300 13 1.700 16.700A16.300 16.300 0 0 0 6.700 19.200l1-1.700-1.600-.8.4-.3a11.500 11.500 0 0 0 11 0l.4.3-1.600.8 1 1.700a16.300 16.300 0 0 0 5-2.500c.4-4.300-.8-8.100-3-11.400zM8.600 14.400c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2zm6.800 0c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2z" fill="currentColor" stroke="none"/>'.replace(
      /(\.\d)00/g,
      '$1'
    ),
  yandex:
    '<circle cx="12" cy="12" r="10.500" fill="#fc3f1d" stroke="none"/><path d="M13.400 18.500h2V5.500h-2.900c-2.900 0-4.400 1.500-4.400 3.700 0 1.700.8 2.700 2.300 3.800l-2.600 5.500h2.200l2.900-6.100-1-.7c-1.200-.8-1.800-1.500-1.800-2.800 0-1.200.9-2 2.500-2h.8z" fill="#fff" stroke="none"/>'.replace(
      /(\.\d)00/g,
      '$1'
    )
});
async function ghSignIn() {
  const fb = await fbInit();
  if (!fb) return;
  try {
    sessionStorage.setItem('vx-gwant', '1');
  } catch (e) {}
  try {
    await fb.auth.signInWithPopup(new firebase.auth.GithubAuthProvider());
  } catch (e) {
    const c = (e && e.code) || '';
    if (/popup-blocked|operation-not-supported/.test(c)) await fb.auth.signInWithRedirect(new firebase.auth.GithubAuthProvider());
    else if (/account-exists/.test(c)) toast(tr('This e-mail already has a profile. Sign in the way you did before.'));
    else if (!/popup-closed|cancelled-popup/.test(c)) toast(tr('Sign-in failed. Try again.') + (c ? ' (' + c + ')' : ''));
  }
}
function wkSignIn(p) {
  const n = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  try {
    sessionStorage.setItem('vx-oa', n);
    const l = sessionStorage.getItem('vx-glink');
    if (l) localStorage.setItem('vx-glink2', l);
  } catch (e) {}
  location.href = String(AUTH3().worker).replace(/\/$/, '') + '/login?p=' + p + '&n=' + n;
}
async function wkBack() {
  const q = new URLSearchParams(location.hash.slice(1)),
    t = q.get('vxt');
  if (!t && !q.get('vxe')) return;
  history.replaceState(null, '', location.pathname + location.search);
  let n = '';
  try {
    n = sessionStorage.getItem('vx-oa') || '';
    sessionStorage.removeItem('vx-oa');
  } catch (e) {}
  if (!t || !n || q.get('vxn') !== n) {
    toast(tr('Sign-in failed. Try again.'));
    return;
  }
  const fb = await fbInit();
  if (!fb) return;
  try {
    const r = await fb.auth.signInWithCustomToken(t),
      o = {};
    if (!r.user.displayName && q.get('nm')) o.displayName = q.get('nm').slice(0, 40);
    if (/^https:\/\/(cdn\.discordapp\.com|avatars\.yandex\.net)\//.test(q.get('ph') || '') && !r.user.photoURL)
      o.photoURL = q.get('ph');
    if (o.displayName || o.photoURL) await r.user.updateProfile(o).catch(() => {});
    try {
      sessionStorage.setItem('vx-gwant', '1');
    } catch (e) {}
    showAnim($('prof'));
    await fbUser(fb.auth.currentUser);
  } catch (e) {
    toast(tr('Sign-in failed. Try again.'));
  }
}
const accDraw46 = accDraw;
accDraw = function () {
  accDraw46();
  const g = $('pgg'),
    A = AUTH3();
  if (!g) return;
  const b = [
    A.github ? ['ghb', 'github', 'GitHub'] : 0,
    A.worker && A.discord ? ['dsb', 'discord', 'Discord'] : 0,
    A.worker && A.yandex ? ['yab', 'yandex', 'Yandex'] : 0
  ].filter(Boolean);
  if (b.length)
    ($('pml') || g).insertAdjacentHTML(
      'afterend',
      `<div class="oab">${b.map(([i, c, n]) => `<button class="tgbig" id="${i}">${ico(c)} ${n}</button>`).join('')}</div>`
    );
};
$('pacc').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'ghb') ghSignIn();
  else if (b.id === 'dsb') wkSignIn('discord');
  else if (b.id === 'yab') wkSignIn('yandex');
});
setTimeout(wkBack, 0);
/* что настроено в воркере: Discord, Яндекс, ретранслятор, уведомления */
async function wkCfg() {
  const A = window.VX_AUTH;
  if (!A || !/^https:\/\/[\w.-]+\/?$/.test(A.worker || '')) return;
  let c = null;
  try {
    c = JSON.parse(localStorage.getItem('voxelify-wkc') || 'null');
  } catch (e) {}
  if (!c || Date.now() - c.at > 3600000) {
    try {
      const r = await fetch(A.worker.replace(/\/$/, '') + '/cfg', { signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        c = { ...(await r.json()), at: Date.now() };
        localStorage.setItem('voxelify-wkc', JSON.stringify(c));
      }
    } catch (e) {}
  }
  if (!c) return;
  A.discord = !!c.discord;
  A.yandex = !!c.yandex;
  A.turn = !!c.turn;
  A.vapid = typeof c.vapid === 'string' && /^[A-Za-z0-9_-]{80,100}$/.test(c.vapid) ? c.vapid : '';
  if (!$('prof').hidden && !$('pacc').hidden) accDraw();
}
setTimeout(wkCfg, 1500);
