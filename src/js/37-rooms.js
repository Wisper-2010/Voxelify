/* ─── Личные комнаты на 2–3 человека: голос, чат, экран ─── */
/* ================= #Личные комнаты на 2–3 человека: голос, чат, экран. Вход не нужен ================= */
/* Сервер комнат (site/auth-worker/rooms-core.js) только знакомит устройства и хранит чат комнаты; голос и экран идут напрямую (WebRTC). Ваша музыка из Voxelify не передаётся: она играет только у вас */
const RMWORKER = 'https://voxelify.wisperplay2010.workers.dev';
const RM = {
  id: '',
  me: null,
  ws: null,
  state: 'idle',
  peers: new Map(),
  chat: [],
  sharer: '',
  mic: null,
  micOn: false,
  micDenied: false,
  scr: null,
  ice: null,
  retry: 0,
  rt: 0,
  leaving: false,
  unread: 0,
  chatOpen: innerWidth >= 760,
  an: null,
  lvl: 0,
  lvlT: 0,
  max: 3,
  vol: { voice: 1, share: 1 },
  snd: { join: '', leave: '', msg: '' }
}; /* собственные звуки: имена файлов от владельца; пусто — тишина */
try {
  Object.assign(RM.vol, JSON.parse(localStorage.getItem('voxelify-rmvol') || '{}'));
} catch (e) {}
const rmBase = () => String(window.VX_ROOMS || RMWORKER).replace(/\/$/, '');
const rmWs = () => rmBase().replace(/^http/, 'ws');
const rmLink = id => location.origin + location.pathname + '#room=' + id;
const rmSave = () => {
  try {
    RM.me && RM.id
      ? sessionStorage.setItem('vx-room', JSON.stringify({ id: RM.id, sk: RM.me.sk, name: RM.me.name }))
      : sessionStorage.removeItem('vx-room');
  } catch (e) {}
};
const rmSnd = k => {
  const f = RM.snd[k];
  if (!f) return;
  try {
    const x = new Audio(f);
    if (FX.m) return;
    voEar(x);
    x.volume = Math.max(0, Math.min(1, ((+FX.v || 0) / 100) * (k === 'msg' ? 0.55 : 1.25)));
    x.play().catch(() => {});
  } catch (e) {}
};
/* #панель */
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="rmv" hidden><div class="rmw" role="dialog" aria-modal="true" aria-labelledby="rmh"><div class="rmtop"><h2 id="rmh">${esc(tr('Rooms'))}</h2><span id="rmnet" role="status" aria-live="polite"></span><button class="g" id="rmx" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div id="rmb0"></div></div></div>`
);
{
  const c = $('chb');
  if (c && !$('rmb'))
    c.insertAdjacentHTML(
      'beforebegin',
      `<button class="g" id="rmb" aria-label="${esc(tr('Rooms'))}" title="${esc(tr('Rooms'))}">${ico('users')}</button>`
    );
}
{
  const h = $('hubppl');
  if (h && !$('hubrm'))
    h.insertAdjacentHTML(
      'beforebegin',
      `<button id="hubrm">${ico('users')}${esc(tr('Rooms'))}<small>${esc(tr('Voice, chat and screen for 2–3 friends'))}</small></button>`
    );
}
function rmOpen() {
  $('rmv').hidden = false;
  document.documentElement.classList.add('rmon');
  rmDraw();
  setTimeout(() => {
    const f = $('rmv').querySelector('input,button.tgbig');
    f && f.focus();
  }, 50);
}
function rmHide() {
  $('rmv').hidden = true;
  document.documentElement.classList.remove('rmon');
  rmMini();
}
$('rmb').onclick = rmOpen;
if ($('hubrm'))
  $('hubrm').onclick = () => {
    hideAnim($('prof'));
    rmOpen();
  };
$('rmx').onclick = rmHide;
$('rmv').addEventListener('keydown', e => {
  if (e.key === 'Escape' && RM.state !== 'call') {
    e.stopPropagation();
    rmHide();
  }
});
/* маленькая полоса, пока комната скрыта: вернуться в звонок */
document.body.insertAdjacentHTML('beforeend', `<button id="rmmini" hidden></button>`);
function rmMini() {
  const b = $('rmmini');
  const on = RM.state === 'call' || RM.state === 'reconnecting';
  b.hidden = !on || !$('rmv').hidden;
  if (!b.hidden)
    b.innerHTML = `${ico(RM.micOn ? 'mic' : 'micoff')}<span>${esc(trf('In the room: {n}', { n: 1 + [...RM.peers.values()].filter(p => p.on).length }))}</span>`;
}
$('rmmini').onclick = rmOpen;
const rmName = () => {
  try {
    return localStorage.getItem('voxelify-rmname') || '';
  } catch (e) {
    return '';
  }
};
/* окно личной комнаты */
function rmDraw() {
  const B = $('rmb0');
  $('rmnet').textContent = RM.state === 'reconnecting' ? tr('Connection lost. Reconnecting…') : '';
  if (RM.state === 'call' || RM.state === 'reconnecting') return rmCallDraw();
  if (!navigator.onLine) {
    B.innerHTML = `<p class="rmnote">${esc(tr('Rooms need the Internet. Your music plays without it.'))}</p>`;
    return;
  }
  if (RM.state === 'full') {
    B.innerHTML = `<p class="rmnote" role="alert"><b>${esc(tr('The room is full'))}</b><br>${esc(trf('Only {n} people can be in a room.', { n: RM.max }))}</p><button class="tg" data-rmnew="1">${esc(tr('Create my own room'))}</button>`;
    return;
  }
  if (RM.state === 'gone') {
    B.innerHTML = `<p class="rmnote" role="alert"><b>${esc(tr('This room is closed'))}</b><br>${esc(tr('Everybody left, so the room and its chat were deleted.'))}</p><button class="tg" data-rmnew="1">${esc(tr('Create my own room'))}</button>`;
    return;
  }
  if (RM.state === 'lost') {
    B.innerHTML = `<p class="rmnote" role="alert"><b>${esc(tr('Couldn’t reconnect'))}</b></p><button class="tgbig" id="rmagain">${esc(tr('Try again'))}</button> <button class="tg" data-rmnew="1">${esc(tr('Leave'))}</button>`;
    return;
  }
  const pre = !!RM.id,
    busy = RM.state === 'joining' || RM.state === 'creating';
  B.innerHTML = `<div class="rmpre">${pre ? `<label class="fld"><span>${esc(tr('Link to the room'))}</span><span class="rmlink"><input id="rmurl" readonly value="${esc(rmLink(RM.id))}" aria-label="${esc(tr('Link to the room'))}"><button class="tg" id="rmcopy">${ico('copy')} ${esc(tr('Copy link'))}</button></span></label><p class="hint">${esc(trf('Up to {n} people. Friends join by the link, no sign-in needed.', { n: RM.max }))}</p>` : `<p class="hint">${esc(trf('A private room for {n} people: voice, chat and screen. Friends join by the link, no sign-in needed.', { n: RM.max }))}</p>`}
  <label class="fld"><span>${esc(tr('Your name in the room'))}</span><input id="rmnm" maxlength="32" autocomplete="nickname" value="${esc(rmName())}"></label>
  ${pre ? `<div class="rmmic" id="rmmicst">${rmMicLine()}</div>` : ''}
  <button class="tgbig" id="${pre ? 'rmjoin' : 'rmmake'}"${busy ? ' disabled' : ''}>${esc(tr(pre ? 'Join' : 'Create room'))}</button></div>`;
}
function rmMicLine() {
  return `<span class="rmmi">${ico(RM.micOn ? 'mic' : 'micoff')}</span><span><b>${esc(tr(RM.micOn ? 'Microphone on' : 'Microphone off'))}</b><small>${esc(tr(RM.micDenied ? 'Access to the microphone is blocked. Allow it in the browser (the lock next to the address). You can still listen, watch and write.' : RM.micOn ? 'Friends will hear you.' : 'You can join without it: listen, watch the screen and write in the chat.'))}</small></span><button class="tg" id="rmmicb" aria-pressed="${RM.micOn}">${esc(tr(RM.micOn ? 'Turn off my microphone' : 'Turn on my microphone'))}</button>${RM.micOn ? '<i class="rmlvl" aria-hidden="true"><i></i></i>' : ''}`;
}
$('rmb0').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'rmmake') rmCreate();
  else if (b.id === 'rmjoin') rmJoin();
  else if (b.id === 'rmcopy' || b.id === 'rminv') rmCopy();
  else if (b.id === 'rmmicb' || b.id === 'rmmic') rmMicToggle();
  else if (b.id === 'rmear') vxEarTap();
  else if (b.id === 'rmshare') rmShare();
  else if (b.id === 'rmleave') rmLeave(true);
  else if (b.id === 'rmchatb') {
    RM.chatOpen = !RM.chatOpen;
    RM.unread = 0;
    rmCallDraw();
  } else if (b.id === 'rmvolb') {
    const p = $('rmvolp');
    p.hidden = !p.hidden;
  } else if (b.id === 'rmfull') {
    const s = $('rmstage');
    if (document.fullscreenElement) document.exitFullscreen();
    else s && s.requestFullscreen && s.requestFullscreen().catch(() => {});
  } else if (b.dataset.rmnew) {
    rmReset();
    history.replaceState(null, '', location.pathname + location.search);
    rmDraw();
  } else if (b.id === 'rmagain') {
    RM.state = 'joining';
    rmConnect();
  }
});
$('rmb0').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.rmv) {
    const k = t.dataset.rmv,
      v = +t.value;
    if (k === 'music') {
      const vl = $('vl');
      vl.value = v;
      vl.dispatchEvent(new Event('input'));
    } else {
      RM.vol[k] = v;
      try {
        localStorage.setItem('voxelify-rmvol', JSON.stringify(RM.vol));
      } catch (x) {}
      rmVolApply();
    }
  }
});
$('rmb0').addEventListener('submit', e => {
  if (e.target.id !== 'rmform') return;
  e.preventDefault();
  const i = $('rmtext'),
    v = i.value.trim();
  if (!v) return;
  rmSend({ t: 'chat', text: v });
  i.value = '';
});
$('rmb0').addEventListener('keydown', e => {
  if (e.target.id === 'rmtext' && e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    $('rmform').requestSubmit();
  } else if (e.target.id === 'rmnm' && e.key === 'Enter') {
    const b = $('rmjoin') || $('rmmake');
    b && b.click();
  }
});
function rmCopy() {
  const l = rmLink(RM.id);
  (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(
    () => toast(tr('Link copied')),
    () => {
      const i = $('rmurl');
      if (i) {
        i.select();
        document.execCommand('copy');
        toast(tr('Link copied'));
      }
    }
  );
}
function rmNameOk() {
  const i = $('rmnm'),
    v = ((i && i.value) || '').replace(/\s+/g, ' ').trim().slice(0, 32);
  if (!v) {
    toast(tr('Write your name for the room'));
    i && i.focus();
    return '';
  }
  try {
    localStorage.setItem('voxelify-rmname', v);
  } catch (e) {}
  return v;
}
/* создать комнату */
async function rmCreate() {
  const n = rmNameOk();
  if (!n) return;
  RM.state = 'creating';
  rmDraw();
  try {
    const r = await fetch(rmBase() + '/rooms', { method: 'POST' });
    const j = await r.json();
    if (!r.ok || !j.id) throw new Error(j.e || 'err');
    RM.id = j.id;
    RM.state = 'idle';
    history.replaceState(null, '', location.pathname + location.search + '#room=' + j.id);
    rmDraw();
    rmCopy();
  } catch (e) {
    RM.state = 'idle';
    rmDraw();
    toast(tr('Couldn’t create the room. Check the Internet and try again.'));
  }
}
/* войти в комнату */
function rmJoin() {
  const n = rmNameOk();
  if (!n) return;
  RM.me = { name: n, sk: '', pid: '' };
  RM.state = 'joining';
  rmDraw();
  rmConnect();
}
/* #соединение с сервером комнат */
function rmSend(o) {
  if (RM.ws && RM.ws.readyState === 1) RM.ws.send(JSON.stringify(o));
}
/* подключиться к серверу комнаты */
function rmConnect() {
  clearTimeout(RM.rt);
  let ws;
  try {
    ws = new WebSocket(rmWs() + '/rooms/' + RM.id + '/ws');
  } catch (e) {
    return rmDrop();
  }
  RM.ws = ws;
  ws.onopen = () => {
    ws.send(JSON.stringify({ t: 'join', name: RM.me.name, sk: RM.me.sk || undefined }));
  };
  ws.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    rmOn(m);
  };
  ws.onclose = e => {
    if (RM.ws !== ws) return;
    RM.ws = null;
    if (RM.leaving) return;
    if (e.code === 4003 || RM.state === 'full') {
      rmStopMedia();
      RM.state = 'full';
      rmDraw();
      return;
    }
    if (e.code === 4004 || RM.state === 'gone') {
      rmStopMedia();
      RM.state = 'gone';
      rmSave();
      rmDraw();
      return;
    }
    if (e.code === 4001) {
      rmStopMedia();
      RM.state = 'lost';
      rmDraw();
      toast(tr('You joined this room in another tab'));
      return;
    }
    rmDrop();
  };
}
/* связь с сервером комнаты пропала */
function rmDrop() {
  if (RM.state !== 'call' && RM.state !== 'reconnecting' && RM.state !== 'joining') {
    return;
  }
  if (RM.state === 'call') {
    RM.state = 'reconnecting';
    RM.retry = 0;
    rmDraw();
    rmMini();
  }
  RM.retry++;
  if (RM.retry > 8) {
    RM.state = 'lost';
    rmDraw();
    rmMini();
    return;
  }
  RM.rt = setTimeout(rmConnect, Math.min(5000, 500 * 2 ** RM.retry));
}
setInterval(() => rmSend({ t: 'ping' }), 20000);
addEventListener('online', () => {
  if (RM.state === 'reconnecting') {
    clearTimeout(RM.rt);
    rmConnect();
  } else if (!$('rmv').hidden) rmDraw();
});
addEventListener('offline', () => {
  if (!$('rmv').hidden && RM.state !== 'call') rmDraw();
});
/* пришло сообщение от сервера комнаты */
async function rmOn(m) {
  switch (m.t) {
    case 'joined': {
      const back = RM.state === 'reconnecting';
      RM.ice = null;
      RM.sigq = [];
      RM.me = { ...RM.me, ...m.you };
      RM.max = m.max || 3;
      RM.state = 'call';
      RM.retry = 0;
      RM.sharer = m.sharer || '';
      RM.chat = m.chat || [];
      rmSave();
      for (const P of RM.peers.values()) rmPcClose(P);
      RM.peers.clear();
      for (const p of m.peers) RM.peers.set(p.pid, { ...p });
      try {
        const r = await fetch(
          `${rmBase()}/rooms/${RM.id}/ice?pid=${encodeURIComponent(RM.me.pid)}&sk=${encodeURIComponent(RM.me.sk)}`
        );
        RM.ice = r.ok ? (await r.json()).iceServers : null;
      } catch (e) {}
      if (!RM.ice) RM.ice = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
      if (RM.micOn) rmSend({ t: 'mic', on: true });
      if (RM.scr) {
        if (RM.sharer && RM.sharer !== RM.me.pid) rmStopShare(true);
        else rmSend({ t: 'share', on: true });
      }
      for (const P of RM.peers.values()) if (P.on) rmPc(P);
      for (const [f0, d0] of (RM.sigq || []).splice(0)) rmSignal(f0, d0);
      if (back) toast(tr('Reconnected'));
      rmDraw();
      rmMini();
      break;
    }
    case 'peer-join':
      RM.peers.set(m.peer.pid, { ...m.peer });
      if (RM.ice) rmPc(RM.peers.get(m.peer.pid));
      rmSnd('join');
      rmCallDraw();
      rmMini();
      break;
    case 'peer-reset': {
      const P = RM.peers.get(m.peer.pid);
      if (P) rmPcClose(P);
      RM.peers.set(m.peer.pid, { ...m.peer });
      if (RM.ice) rmPc(RM.peers.get(m.peer.pid));
      rmCallDraw();
      break;
    }
    case 'peer': {
      const P = RM.peers.get(m.peer.pid);
      if (!P) break;
      const was = P.on;
      Object.assign(P, m.peer);
      if (was && !P.on) {
        /* обрыв: держим место, звонок может вернуться */
      }
      if (!was && P.on) rmPc(P);
      rmCallDraw();
      rmMini();
      break;
    }
    case 'peer-leave': {
      const P = RM.peers.get(m.pid);
      if (P) {
        rmPcClose(P);
        RM.peers.delete(m.pid);
        rmSnd('leave');
      }
      if (RM.sharer === m.pid) RM.sharer = '';
      rmCallDraw();
      rmMini();
      break;
    }
    case 'signal':
      rmSignal(m.from, m.data);
      break;
    case 'chat':
      RM.chat.push(m.msg);
      if (RM.chat.length > 200) RM.chat.shift();
      if (m.msg.pid !== RM.me.pid) {
        rmSnd('msg');
        if (!RM.chatOpen || $('rmv').hidden) RM.unread++;
      }
      rmChatDraw();
      break;
    case 'sharer':
      RM.sharer = m.pid || '';
      if (RM.scr && RM.sharer !== RM.me.pid && RM.sharer) rmStopShare(true);
      rmCallDraw();
      break;
    case 'share-busy': {
      const P = RM.peers.get(m.pid);
      rmStopShare(true);
      RM.sharer = m.pid;
      rmCallDraw();
      toast(trf('{name} is showing the screen now', { name: P ? P.name : '' }));
      break;
    }
    case 'full':
      RM.state = 'full';
      break;
    case 'gone':
      RM.state = 'gone';
      break;
    case 'error':
      if (m.e === 'name') toast(tr('Write your name for the room'));
      else if (m.e === 'slow') toast(tr('Too many messages. Wait a moment.'));
      break;
  }
}
/* #WebRTC: одно соединение на друга. Предлагает тот, у кого номер меньше; три постоянные линии: голос, экран, звук экрана */
function rmPc(P) {
  if (P.pc || !P.on) return P.pc;
  const pc = new RTCPeerConnection({ iceServers: RM.ice || [] });
  P.pc = pc;
  P.q = [];
  P.init = RM.me.pid < P.pid;
  try {
    const dc = (P.pd = pc.createDataChannel('pad', { negotiated: true, id: 9 }));
    dc.onmessage = e => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      pnMsg(m, dc, null);
    };
  } catch (x) {}
  if (P.init) {
    const tx = ['audio', 'video', 'audio'].map(k => pc.addTransceiver(k, { direction: 'sendrecv' }));
    P.tx = { mic: tx[0], vid: tx[1], sa: tx[2] };
    rmTracks(P);
  }
  pc.onicecandidate = e => rmSend({ t: 'signal', to: P.pid, data: { c: e.candidate ? e.candidate.toJSON() : null } });
  pc.ontrack = e => rmTrack(P, e);
  pc.onnegotiationneeded = async () => {
    if (!P.init || P.pc !== pc) return;
    try {
      await pc.setLocalDescription(await pc.createOffer());
      rmSend({ t: 'signal', to: P.pid, data: { d: pc.localDescription.toJSON() } });
    } catch (x) {}
  };
  pc.onconnectionstatechange = () => {
    if (P.pc !== pc) return;
    P.cs = pc.connectionState;
    if (pc.connectionState === 'failed' && P.init) {
      try {
        pc.restartIce();
      } catch (x) {}
    }
    rmCallDraw();
  };
  return pc;
}
async function rmSignal(from, data) {
  if (!RM.ice) {
    (RM.sigq = RM.sigq || []).push([from, data]);
    return;
  }
  const P = RM.peers.get(from);
  if (!P || !data) return;
  const pc = P.pc || rmPc(P);
  if (!pc) return;
  try {
    if (data.d) {
      if (data.d.type === 'offer') {
        if (P.init) return;
        await pc.setRemoteDescription(data.d);
        if (!P.tx) {
          const t = pc.getTransceivers();
          P.tx = { mic: t[0], vid: t[1], sa: t[2] };
          t.slice(0, 3).forEach(x => {
            try {
              x.direction = 'sendrecv';
            } catch (e) {}
          });
          await rmTracks(P);
        }
        await pc.setLocalDescription(await pc.createAnswer());
        rmSend({ t: 'signal', to: from, data: { d: pc.localDescription.toJSON() } });
      } else if (data.d.type === 'answer' && pc.signalingState === 'have-local-offer') await pc.setRemoteDescription(data.d);
      for (const c of P.q.splice(0))
        try {
          await pc.addIceCandidate(c);
        } catch (e) {}
    } else if ('c' in data) {
      if (!data.c) return;
      if (!pc.remoteDescription) P.q.push(data.c);
      else
        try {
          await pc.addIceCandidate(data.c);
        } catch (e) {}
    }
  } catch (e) {}
}
async function rmTracks(P) {
  if (!P.tx) return;
  const mt = RM.micOn && RM.mic ? RM.mic.getAudioTracks()[0] : null,
    mine = RM.sharer === RM.me.pid || (RM.scr && !RM.sharer),
    vt = mine && RM.scr ? RM.scr.getVideoTracks()[0] || null : null,
    at = mine && RM.scr ? RM.scr.getAudioTracks()[0] || null : null;
  try {
    await P.tx.mic.sender.replaceTrack(mt);
  } catch (e) {}
  try {
    await P.tx.vid.sender.replaceTrack(vt);
  } catch (e) {}
  try {
    await P.tx.sa.sender.replaceTrack(at);
  } catch (e) {}
  if (vt)
    try {
      const s = P.tx.vid.sender,
        p = s.getParameters();
      p.degradationPreference = 'maintain-resolution';
      if (!p.encodings || !p.encodings.length) p.encodings = [{}];
      p.encodings[0].maxBitrate = 2500000;
      await s.setParameters(p);
    } catch (e) {}
}
/* пришёл его голос, экран или звук экрана */
function rmTrack(P, e) {
  const i = P.pc.getTransceivers().indexOf(e.transceiver),
    tr0 = e.track;
  if (i === 0) {
    if (!P.va) {
      P.va = new Audio();
      P.va.autoplay = true;
      voEar(P.va);
    }
    P.va.srcObject = new MediaStream([tr0]);
    P.va.volume = Math.min(1, RM.vol.voice);
    P.va.play().catch(() => {});
  } else if (i === 2) {
    if (!P.sa) {
      P.sa = new Audio();
      P.sa.autoplay = true;
      voEar(P.sa);
    }
    P.sa.srcObject = new MediaStream([tr0]);
    P.sa.volume = Math.min(1, RM.vol.share);
    P.sa.play().catch(() => {});
  } else if (i === 1) {
    P.vs = new MediaStream([tr0]);
    rmStage();
  }
}
function rmPcClose(P) {
  try {
    P.pc && P.pc.close();
  } catch (e) {}
  P.pc = null;
  P.pd = null;
  P.tx = null;
  for (const k of ['va', 'sa'])
    if (P[k]) {
      try {
        P[k].pause();
        P[k].srcObject = null;
      } catch (e) {}
      P[k] = null;
    }
  P.vs = null;
}
/* громкость голосов и экрана */
function rmVolApply() {
  const c = v => Math.max(0, Math.min(1, +v || 0));
  for (const P of RM.peers.values()) {
    if (P.va) P.va.volume = c(RM.vol.voice);
    if (P.sa) P.sa.volume = c(RM.vol.share);
  }
}
/* #микрофон: по умолчанию выключен; разрешение спрашиваем только по кнопке */
async function rmMicToggle() {
  if (RM.micBusy) return;
  RM.micBusy = true;
  try {
    await rmMicToggle0();
  } finally {
    RM.micBusy = false;
  }
}
async function rmMicToggle0() {
  if (RM.micOn) {
    RM.micOn = false;
    if (RM.mic) RM.mic.getTracks().forEach(t => t.stop());
    RM.mic = null;
    rmMeterStop();
  } else {
    try {
      RM.mic = await micGet();
      RM.micOn = true;
      RM.micDenied = false;
      rmMeter();
    } catch (e) {
      RM.micOn = false;
      RM.micDenied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      toast(
        tr(
          RM.micDenied
            ? 'Access to the microphone is blocked. Allow it in the browser (the lock next to the address). You can still listen, watch and write.'
            : 'No microphone found'
        )
      );
    }
  }
  for (const P of RM.peers.values()) rmTracks(P);
  rmSend({ t: 'mic', on: RM.micOn });
  if (RM.state === 'call' || RM.state === 'reconnecting') rmCallDraw();
  else {
    const s = $('rmmicst');
    if (s) s.innerHTML = rmMicLine();
  }
  rmMini();
}
function rmMeter() {
  rmMeterStop();
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(),
      src = c.createMediaStreamSource(RM.mic),
      an = c.createAnalyser();
    an.fftSize = 512;
    src.connect(an); /* не подключён к колонкам: себя вы не слышите */
    const d = new Uint8Array(an.fftSize);
    RM.an = { c, an };
    RM.lvlT = setInterval(() => {
      an.getByteTimeDomainData(d);
      let s = 0;
      for (const v of d) s += (v - 128) * (v - 128);
      RM.lvl = Math.sqrt(s / d.length) / 128;
      const b = document.querySelector('.rmlvl>i');
      if (b) b.style.width = Math.min(100, RM.lvl * 400) + '%';
    }, 120);
  } catch (e) {}
}
function rmMeterStop() {
  clearInterval(RM.lvlT);
  if (RM.an) {
    try {
      RM.an.c.close();
    } catch (e) {}
    RM.an = null;
  }
  RM.lvl = 0;
}
/* #экран: один человек за раз; «Прекратить показ» в браузере останавливает его для всех, голос остаётся */
async function rmShare() {
  if (RM.scr) return rmStopShare();
  if (RM.sharer && RM.sharer !== RM.me.pid) {
    const P = RM.peers.get(RM.sharer);
    toast(trf('{name} is showing the screen now', { name: P ? P.name : '' }));
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    toast(tr('This browser can’t show the screen'));
    return;
  }
  let s;
  try {
    s = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 15, max: 30 } },
      audio: true,
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'include',
      systemAudio: 'include'
    });
  } catch (e) {
    return;
  } /* выбор отменён: звонок продолжается */
  if (RM.state !== 'call' && RM.state !== 'reconnecting') {
    s.getTracks().forEach(t => t.stop());
    return;
  }
  RM.scr = s;
  const v = s.getVideoTracks()[0];
  if (v) {
    try {
      v.contentHint = 'detail';
    } catch (e) {}
    v.addEventListener('ended', () => rmStopShare());
  }
  if (!s.getAudioTracks().length) toast(tr('The screen is shown without sound: the browser gave only the picture.'));
  RM.sharer = RM.me.pid;
  rmSend({ t: 'share', on: true });
  for (const P of RM.peers.values()) rmTracks(P);
  rmCallDraw();
}
function rmStopShare(quiet) {
  const s = RM.scr;
  RM.scr = null;
  if (s) s.getTracks().forEach(t => t.stop());
  if (RM.sharer === RM.me.pid) {
    RM.sharer = '';
    rmSend({ t: 'share', on: false });
  }
  for (const P of RM.peers.values()) rmTracks(P);
  rmCallDraw();
}
/* #выход: микрофон и экран освобождаются */
function rmStopMedia() {
  if (RM.scr) {
    RM.scr.getTracks().forEach(t => t.stop());
    RM.scr = null;
  }
  if (RM.mic) {
    RM.mic.getTracks().forEach(t => t.stop());
    RM.mic = null;
  }
  RM.micOn = false;
  rmMeterStop();
  for (const P of RM.peers.values()) rmPcClose(P);
  RM.peers.clear();
  RM.sharer = '';
}
function rmLeave() {
  RM.leaving = true;
  rmSend({ t: 'leave' });
  const ws = RM.ws;
  RM.ws = null;
  try {
    ws && ws.close(1000);
  } catch (e) {}
  rmStopMedia();
  rmReset();
  try {
    sessionStorage.removeItem('vx-room');
  } catch (e) {}
  history.replaceState(null, '', location.pathname + location.search);
  rmDraw();
  rmMini();
}
function rmReset() {
  clearTimeout(RM.rt);
  rmStopMedia();
  RM.id = '';
  RM.me = null;
  RM.chat = [];
  RM.state = 'idle';
  RM.leaving = false;
  RM.unread = 0;
}
/* #звонок */
function rmSpeaking(P) {
  try {
    if (!P.tx || !P.on || !P.mic) return false;
    const s = P.tx.mic.receiver.getSynchronizationSources();
    const x = s && s[0];
    return !!(x && x.audioLevel > 0.03 && performance.timeOrigin + performance.now() - x.timestamp < 700);
  } catch (e) {
    return false;
  }
}
/* ниже дополнена 2 раза, все места: node tools/where.js rmCallDraw */
function rmCallDraw() {
  const B = $('rmb0');
  if (RM.state !== 'call' && RM.state !== 'reconnecting') return;
  $('rmnet').textContent = RM.state === 'reconnecting' ? tr('Connection lost. Reconnecting…') : '';
  if (!B.querySelector('.rmcall')) {
    B.innerHTML = `<div class="rmcall"><section class="rmstage" id="rmstage" hidden aria-label="${esc(tr('Screen'))}"><video id="rmvid" playsinline autoplay muted></video><div class="rmstbar"><span id="rmsttx"></span><button class="tg" id="rmfull">${ico('max')} ${esc(tr('Full screen'))}</button></div></section><ul class="rmppl" id="rmppl" aria-label="${esc(tr('People in the room'))}"></ul><aside class="rmchat" id="rmchat" aria-label="${esc(tr('Chat'))}"><ol id="rmmsgs" aria-live="polite"></ol><form id="rmform"><textarea id="rmtext" rows="1" maxlength="2000" placeholder="${esc(tr('Message'))}" aria-label="${esc(tr('Message'))}"></textarea><button type="button" class="g emobt" data-emob="rmtext" aria-label="${esc(tr('Emoji'))}" title="${esc(tr('Emoji'))}">${ico('smile')}</button><button class="tgbig" aria-label="${esc(tr('Send'))}">${ico('send')}</button></form></aside>
  <div class="rmbar" role="toolbar" aria-label="${esc(tr('Call controls'))}"><button class="rmbt" id="rmmic"></button><button class="rmbt" id="rmear"></button><button class="rmbt" id="rmshare"></button><button class="rmbt" id="rmchatb"></button><button class="rmbt" id="rmvolb" aria-haspopup="true">${ico('vol')}<span>${esc(tr('Volume'))}</span></button><button class="rmbt" id="rminv">${ico('copy')}<span>${esc(tr('Invite'))}</span></button><button class="rmbt rmout" id="rmleave">${ico('phoneoff')}<span>${esc(tr('Leave'))}</span></button>
  <div id="rmvolp" class="rmvolp" hidden>${[
    ['voice', 'Voices of friends', 1],
    ['share', 'Sound of the shared screen', 1],
    ['music', 'My music (only I hear it)', 1]
  ]
    .map(
      ([k, l, mx]) =>
        `<label class="rmvr"><span>${esc(tr(l))}</span><input type="range" min="0" max="${k === 'music' ? 1 : mx}" step="0.05" data-rmv="${k}" value="${k === 'music' ? ($('vl') ? $('vl').value : 1) : Math.min(mx, RM.vol[k])}"></label>`
    )
    .join('')}</div></div></div>`;
    rmChatDraw();
  }
  const sharing = !!RM.sharer,
    mine = RM.sharer === RM.me.pid;
  B.querySelector('.rmcall').classList.toggle('sharing', sharing);
  B.querySelector('.rmcall').classList.toggle('chatoff', !RM.chatOpen);
  $('rmmic').innerHTML =
    `${ico(RM.micOn ? 'mic' : 'micoff')}<span>${esc(tr(RM.micOn ? 'My microphone: on' : 'My microphone: off'))}</span>`;
  $('rmmic').setAttribute('aria-pressed', RM.micOn);
  $('rmshare').innerHTML = `${ico(mine ? 'stop' : 'screen')}<span>${esc(tr(mine ? 'Stop showing' : 'Show screen'))}</span>`;
  $('rmshare').setAttribute('aria-pressed', mine);
  $('rmshare').disabled = sharing && !mine;
  $('rmchatb').innerHTML = `${ico('chat')}<span>${esc(tr('Chat'))}${RM.unread ? ` <b class="rmun">${RM.unread}</b>` : ''}</span>`;
  $('rmchatb').setAttribute('aria-pressed', RM.chatOpen);
  $('rmchatb').setAttribute('aria-expanded', RM.chatOpen);
  const me = { pid: RM.me.pid, name: RM.me.name, mic: RM.micOn, on: RM.state === 'call', me: 1 },
    L = [me, ...RM.peers.values()];
  $('rmppl').innerHTML =
    L.map(p => {
      const sp = p.me ? RM.micOn && RM.lvl > 0.04 : rmSpeaking(p),
        st = !p.on ? tr('reconnecting…') : !p.mic ? tr('microphone off') : sp ? tr('speaking') : '',
        conn = !p.me && p.on && p.cs && p.cs !== 'connected' ? tr('connecting…') : '';
      return `<li class="rmp${sp ? ' sp' : ''}${p.on ? '' : ' off'}" data-pid="${esc(p.pid)}"><span class="rmav" aria-hidden="true">${esc((p.name || '?').trim().charAt(0).toUpperCase())}</span><span class="rmpn"><b>${esc(p.name)}${p.me ? ` <small>(${esc(tr('you'))})</small>` : ''}</b><small>${p.mic ? '' : ico('micoff') + ' '}${esc([RM.sharer === p.pid ? tr('shows the screen') : '', st, conn].filter(Boolean).join(' · '))}</small></span></li>`;
    }).join('') +
    (L.length < RM.max
      ? `<li class="rmp rmwait"><span class="rmpn"><small>${esc(trf('Free places: {n}. Send the link to friends.', { n: RM.max - L.length }))}</small></span></li>`
      : '');
  rmStage();
  rmMini();
}
function rmStage() {
  const S = $('rmstage');
  if (!S) return;
  const v = $('rmvid');
  if (!RM.sharer) {
    S.hidden = true;
    if (v.srcObject) v.srcObject = null;
    return;
  }
  const mine = RM.sharer === RM.me.pid,
    P = RM.peers.get(RM.sharer),
    st = mine ? RM.scr && new MediaStream(RM.scr.getVideoTracks()) : P && P.vs;
  S.hidden = false;
  $('rmsttx').textContent = mine ? tr('You are showing your screen') : trf('{name} shows the screen', { name: P ? P.name : '' });
  if (st && v.srcObject !== st && (!v.srcObject || v.srcObject.getVideoTracks()[0] !== st.getVideoTracks()[0])) v.srcObject = st;
  v.play().catch(() => {});
}
function rmChatDraw() {
  const L = $('rmmsgs');
  if (!L) return;
  const near = L.scrollHeight - L.scrollTop - L.clientHeight < 80;
  L.innerHTML =
    RM.chat
      .map(
        m =>
          `<li class="${m.pid === (RM.me && RM.me.pid) ? 'mine' : ''}"><b>${esc(m.name)}</b> <small>${esc(hhmm(m.at))}</small><p>${esc(m.text)}</p></li>`
      )
      .join('') ||
    `<li class="rmempty"><small>${esc(tr('Messages are seen only by the people in this room and are deleted with it.'))}</small></li>`;
  if (near) L.scrollTop = L.scrollHeight;
  if (RM.chatOpen && !$('rmv').hidden) RM.unread = 0;
  const b = $('rmchatb');
  if (b && RM.unread) b.querySelector('span').innerHTML = `${esc(tr('Chat'))} <b class="rmun">${RM.unread}</b>`;
}
setInterval(() => {
  if (RM.state === 'call' && !$('rmv').hidden) {
    const ul = $('rmppl');
    if (ul && !ul.contains(document.activeElement)) rmCallDraw();
  }
}, 400);
/* #ссылка #room=… открывает комнату; после обновления страницы вы на том же месте */
function rmFromHash() {
  const m = location.hash.match(/room=([A-Za-z0-9_-]{22})/);
  if (!m) return;
  if (RM.id === m[1] && RM.state !== 'idle') return rmOpen();
  rmReset();
  RM.id = m[1];
  let s = null;
  try {
    s = JSON.parse(sessionStorage.getItem('vx-room') || 'null');
  } catch (e) {}
  if (s && s.id === RM.id && s.sk && navigator.onLine) {
    RM.me = { name: s.name, sk: s.sk, pid: '' };
    RM.state = 'joining';
    rmConnect();
  }
  rmOpen();
}
addEventListener('hashchange', rmFromHash);
setTimeout(rmFromHash, 300);
window.__rmReady = 1;
/* #звуки владельца для комнат */
RM.snd = { join: 'sounds/enter_room.mp3', leave: 'sounds/left_room.mp3', msg: 'sounds/message.mp3' };
/* подготовить при открытии комнаты, чтобы первый звук был сразу */
$('rmb0').addEventListener(
  'click',
  () => {
    if (RM._sw) return;
    RM._sw = 1;
    for (const f of Object.values(RM.snd))
      try {
        const x = new Audio(f);
        x.preload = 'auto';
        x.load();
      } catch (e) {}
  },
  { capture: true }
);
