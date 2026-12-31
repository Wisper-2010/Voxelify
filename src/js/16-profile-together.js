/* ─── Профиль, слушать вместе, будильник, M3U ─── */
/* ================= #Профиль, слушать вместе, будильник, M3U, зимнее настроение, что нового ================= */
/* #Профиль: хранится только на этом устройстве, другие видят его лишь внутри совместного прослушивания */
var prof = { name: '', bio: '', col: '', av: '', genre: '' };
try {
  const v = JSON.parse(localStorage.getItem('voxelify-prof') || 'null');
  if (v && typeof v === 'object') prof = { ...prof, ...v };
} catch (e) {}
/* запомнить профиль на устройстве и отправить в облако */
function profSave() {
  try {
    localStorage.setItem('voxelify-prof', JSON.stringify(prof));
  } catch (e) {
    toast(tr('Not enough space on the device'));
  }
  if (window.__accReady) {
    accSave();
    fbPush();
  }
}
/* имя человека (или «Слушатель», если не задано) */
function profName() {
  return (prof.name || '').trim().slice(0, 20) || tr('Listener');
}
/* та часть профиля, которую видят другие */
function profPub() {
  return {
    name: profName(),
    col: prof.col || AC,
    av: prof.av || '',
    bio: (prof.bio || '').slice(0, 160),
    genre: (prof.genre || '').slice(0, 32),
    bd: window.__fxReady && prof.sb !== false ? myBadges() : [],
    h: prof.handle || '',
    frame: prof.frame || ''
  };
}
/* аватар: картинка или первая буква на цветном фоне */
function avHtml(p, px) {
  p = p || {};
  const c = /^#[0-9a-f]{6}$/i.test(p.col || '') ? p.col : '#8b5cf6';
  if (p.av && /^data:image\//.test(p.av)) return `<img class="av" src="${p.av}" alt="" style="width:${px}px;height:${px}px">`;
  const n = String(p.name || '?').trim();
  return `<span class="av" style="width:${px}px;height:${px}px;font-size:${Math.round(px * 0.44)}px;--c:${c}">${esc((n[0] || '?').toUpperCase())}</span>`;
}
function mebUpd() {
  /* пока страница собирается, рамки ещё не описаны: первый раз кнопку рисует файл 47 */
  if (!window.__frReady) return;
  $('meb').innerHTML = loggedIn() ? avFr({ ...profPub(), frimg: prof.frimg }, 30) : '<span class="avn">' + ico('user') + '</span>';
}
const PCOL = [
  '#8b5cf6',
  '#ec4899',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
  '#64748b'
];
/* Окно «Профиль» целиком. Вызывается после любой перемены; каждый шаг рисует свою часть */
function profDraw() {
  profCardDraw();
  profForm();
  /* значки */
  badgeCheck();
  $('pbdg').innerHTML = badgesHtml();
  /* какая часть окна видна: вход, просмотр, редактор или настройки */
  profScreens();
  /* имя, шрифт, форма аватара */
  custEdUI();
  profMenu();
  /* под карточкой: языки музыки и любимые треки */
  profLangs();
  pinRedraw();
  /* вкладки редактора */
  psStudio();
  pinFill();
  /* цвет карточки и статус в редакторе */
  cbgSw();
  stEdUI();
}
/* карточка сверху: обложка, аватар, имя, медали, песня, цвет, статус */
function profCardDraw() {
  const c = $('pcard');
  c.innerHTML = profCard();
  psCardAdd(c, prof, true);
  cbgPaint(c, prof);
  custApply(c, prof);
  frFitAll();
}
/* поля и цвета редактора. Поле, в котором сейчас пишут, не трогаем */
function profForm() {
  for (const [id, k] of [
    ['pfn', 'name'],
    ['pfbio', 'bio'],
    ['pfg', 'genre']
  ])
    if (document.activeElement !== $(id)) $(id).value = prof[k] || '';
  const c = (prof.col || '').toLowerCase();
  $('pfsw').innerHTML = PCOL.map(
    x => `<button class="dot ${x === c ? 'on' : ''}" data-c="${x}" style="background:${x}" aria-label="${x}"></button>`
  ).join('');
  $('pfcp').style.setProperty('--c', prof.col || AC);
  $('pfclr').hidden = !prof.av;
}
/* кнопки под профилем: комната и то, что видит только команда Voxelify */
function profMenu() {
  $('hubtog').querySelector('small').textContent = T
    ? trf(T.role === 'host' ? 'Your room {code}' : 'In a room', { code: T.code })
    : tr('Same music, different devices');
  $('hubadc').hidden = !adcOwner();
  $('hubid').hidden = !idCan();
  $('hublb').hidden = !fbOn();
  $('hubsva').hidden = !isStaffMod();
  $('hubmr').hidden = !(isStaffMod() || myStaff() === 'help');
}
/* открыть профиль */
function profOpen() {
  if (window.__accReady) {
    accView = '';
    profEd = false;
  }
  profDraw();
  showAnim($('prof'));
}
$('meb').onclick = profOpen;
$('profx').onclick = () => hideAnim($('prof'));
$('prof').onclick = e => {
  if (e.target === $('prof')) hideAnim($('prof'));
};
$('pfn').oninput = e => {
  prof.name = e.target.value.slice(0, 20);
  profSave();
  profCardDraw();
  mebUpd();
  togProfPush();
};
$('pfbio').oninput = e => {
  prof.bio = e.target.value.slice(0, 160);
  profSave();
  profCardDraw();
  togProfPush();
};
$('pfg').oninput = e => {
  prof.genre = e.target.value.slice(0, 32);
  profSave();
  profCardDraw();
  togProfPush();
};
$('pfsw').onclick = e => {
  const d = e.target.closest('.dot');
  if (!d) return;
  prof.col = d.dataset.c;
  profSave();
  profDraw();
  mebUpd();
  togProfPush();
};
$('pfcp').onclick = () => {
  const p = prof.col;
  pickColor(prof.col || AC, {
    live: c => {
      prof.col = c;
      profCardDraw();
    },
    ok: c => {
      prof.col = c;
      profSave();
      profDraw();
      mebUpd();
      togProfPush();
    },
    cancel: () => {
      prof.col = p;
      profDraw();
    }
  });
};
$('pfpick').onclick = () => $('pff').click();
$('pfclr').onclick = () => {
  prof.av = '';
  profSave();
  profDraw();
  mebUpd();
  togProfPush();
};
$('pff').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const im = new Image(),
    u = URL.createObjectURL(f);
  im.onload = () => {
    const S = 160,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d'),
      m = Math.min(im.width, im.height);
    x.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, S, S);
    URL.revokeObjectURL(u);
    prof.av = c.toDataURL('image/jpeg', 0.82);
    profSave();
    profDraw();
    mebUpd();
    togProfPush();
  };
  im.onerror = () => {
    URL.revokeObjectURL(u);
    toast(tr('Couldn’t open this picture'));
  };
  im.src = u;
};
$('hubtog').onclick = () => {
  hideAnim($('prof'));
  togOpen();
};
$('hubwr').onclick = () => {
  hideAnim($('prof'));
  wrOpen();
};
$('hubalm').onclick = () => {
  hideAnim($('prof'));
  almOpen();
};
$('hubfoc').onclick = () => {
  hideAnim($('prof'));
  focOpen();
};

/* #Слушать вместе: устройства говорят напрямую (WebRTC). Бесплатный сервер PeerJS только знакомит их */
var T = null;
const PJX = { label: 'dc', reliable: true, serialization: 'json', browser: 'chrome' };
const SIG = 'wss://0.peerjs.com/peerjs?key=peerjs';
const ICE = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }
];
function togGuest() {
  return !!T && T.role === 'guest';
}
function togLock() {
  return togGuest() && !T.hold && !!queue[idx] && !!queue[idx].tg;
}
const togHostName = () => {
  const h = T && (T.members || []).find(m => m.host);
  return h ? h.p.name : tr('The host');
};
/* код комнаты «Слушать вместе» */
function togCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const r = crypto.getRandomValues(new Uint8Array(6));
  for (const x of r) s += A[x % A.length];
  return s;
}
/* канал, через который люди находят друг друга; музыка по нему не идёт */
function sigOpen(id) {
  return new Promise((ok, no) => {
    let ws,
      done = false;
    try {
      ws = new WebSocket(
        (window.VX_SIG || SIG) +
          '&id=' +
          encodeURIComponent(id) +
          '&token=' +
          Math.random().toString(36).slice(2) +
          '&version=1.5.4'
      );
    } catch (e) {
      no(e);
      return;
    }
    const tm = setTimeout(() => {
      if (!done) {
        done = true;
        try {
          ws.close();
        } catch (e) {}
        no(new Error('timeout'));
      }
    }, 12000);
    ws.onmessage = e => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      if (m.type === 'OPEN') {
        if (!done) {
          done = true;
          clearTimeout(tm);
          ws._hb = setInterval(() => {
            if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}');
          }, 5000);
          ok(ws);
        }
        return;
      }
      if (!done && (m.type === 'ID-TAKEN' || m.type === 'INVALID-KEY' || m.type === 'ERROR')) {
        done = true;
        clearTimeout(tm);
        try {
          ws.close();
        } catch (x) {}
        no(new Error(m.type));
        return;
      }
      sigMsg(ws, m).catch(() => {});
    };
    ws.onclose = () => {
      clearInterval(ws._hb);
      clearTimeout(tm);
      if (!done) {
        done = true;
        no(new Error('closed'));
      } else if (T && T.ws === ws) sigLost();
    };
  });
}
/* отправить сообщение по этому каналу */
function sigSend(dst, type, payload) {
  try {
    if (T && T.ws && T.ws.readyState === 1) T.ws.send(JSON.stringify({ type, payload, dst }));
  } catch (e) {}
}
async function sigLost() {
  if (!T || T.role !== 'host') return;
  const me = T;
  for (let n = 0; n < 4; n++) {
    await new Promise(r => setTimeout(r, 3000 * (n + 1)));
    if (T !== me) return;
    try {
      const ws = await sigOpen('voxelify-' + me.code.toLowerCase());
      if (T !== me) {
        ws.close();
        return;
      }
      me.ws = ws;
      return;
    } catch (e) {}
  }
}
const sdpOf = d => {
  const o = d && d.toJSON ? d.toJSON() : { type: d.type, sdp: d.sdp };
  if (o && typeof o.sdp === 'string') o.sdp = muSdp(o.sdp);
  return o;
};
/* прямое соединение с одним человеком */
function togPeer(id, init) {
  const pc = new RTCPeerConnection({ iceServers: ICE }),
    p = { id, pc, dc: null, prof: null, sent: new Set(), cand: [], ready: false };
  T.peers.set(id, p);
  pc.onicecandidate = e => {
    if (e.candidate)
      sigSend(id, 'CANDIDATE', {
        candidate: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate,
        type: 'data',
        connectionId: 'vx'
      });
  };
  pc.onconnectionstatechange = () => {
    const s = pc.connectionState;
    if (s === 'failed' || s === 'closed') togDrop(id);
  };
  const wire = dc => {
    p.dc = dc;
    dc.binaryType = 'arraybuffer';
    dc.onopen = () => togOpened(p);
    dc.onclose = () => togDrop(id);
    dc.onmessage = e => togData(p, e.data);
  };
  if (init) {
    wire(pc.createDataChannel('vx', { ordered: true }));
    pc.createOffer()
      .then(o => pc.setLocalDescription(o))
      .then(() => sigSend(id, 'OFFER', { sdp: sdpOf(pc.localDescription), type: 'data', connectionId: 'vx', ...PJX }))
      .catch(() => {});
  } else pc.ondatachannel = e => wire(e.channel);
  return p;
}
/* пришло предложение соединиться или ответ на него */
async function sigMsg(ws, m) {
  if (!T || T.ws !== ws) return;
  const src = m.src,
    pl = m.payload || {};
  if (m.type === 'OFFER' && T.role === 'host') {
    if (!pl.sdp) return;
    if (T.peers.has(src)) togDrop(src, true);
    if (T.peers.size >= 12) {
      return;
    }
    const p = togPeer(src, false);
    await p.pc.setRemoteDescription(pl.sdp);
    for (const c of p.cand.splice(0)) p.pc.addIceCandidate(c).catch(() => {});
    await p.pc.setLocalDescription(await p.pc.createAnswer());
    sigSend(src, 'ANSWER', { sdp: sdpOf(p.pc.localDescription), type: 'data', connectionId: 'vx', ...PJX });
  } else if (m.type === 'ANSWER') {
    const p = T.peers.get(src);
    if (p && pl.sdp && !p.pc.remoteDescription) {
      await p.pc.setRemoteDescription(pl.sdp);
      for (const c of p.cand.splice(0)) p.pc.addIceCandidate(c).catch(() => {});
    }
  } else if (m.type === 'CANDIDATE') {
    const p = T.peers.get(src);
    if (!p || !pl.candidate) return;
    if (p.pc.remoteDescription) p.pc.addIceCandidate(pl.candidate).catch(() => {});
    else p.cand.push(pl.candidate);
  } else if (m.type === 'EXPIRE' && togGuest() && src === T.host && !T.joined) togFail('notfound');
}
/* отправить одному человеку напрямую */
function dcSend(p, m) {
  try {
    if (p.dc && p.dc.readyState === 'open') {
      p.dc.send(typeof m === 'string' ? m : JSON.stringify(m));
      return true;
    }
  } catch (e) {}
  return false;
}
/* отправить всем в комнате */
function togAll(m, except) {
  const s = JSON.stringify(m);
  if (T)
    T.peers.forEach(p => {
      if (p.ready && p.id !== except) dcSend(p, s);
    });
}
/* список людей в комнате */
function togMembers() {
  const l = [{ id: 'host', p: profPub(), host: true }];
  T.peers.forEach(p => {
    if (p.ready && p.prof) l.push({ id: p.id, p: p.prof });
  });
  return l;
}
function togOpened(p) {
  if (!T) return;
  if (T.role === 'guest') {
    T.joined = true;
    clearTimeout(T.jt);
    badgeFlag('friend');
    dcSend(p, { t: 'hi', p: profPub() });
    togPing();
    T.pi = setInterval(togPing, 10000);
    setTimeout(togPing, 1500);
    setTimeout(togPing, 3500);
    togDraw();
    togBarUpd();
  }
}
function togPing() {
  if (togGuest()) {
    const p = T.peers.get(T.host);
    if (p) dcSend(p, { t: 'ping', c: Date.now() });
  }
}
function togDrop(id, quiet) {
  if (!T) return;
  const p = T.peers.get(id);
  if (!p) return;
  T.peers.delete(id);
  try {
    p.dc && p.dc.close();
  } catch (e) {}
  try {
    p.pc.close();
  } catch (e) {}
  if (T.role === 'host') {
    if (p.ready && !quiet) {
      toast(trf('{name} left', { name: p.prof ? p.prof.name : tr('Listener') }));
      togAll({ t: 'mem', l: togMembers() });
    }
    togRoomDraw();
  } else if (id === T.host && !quiet) {
    const j = T.joined;
    togLeave(true);
    toast(tr(j ? 'The connection to the room was lost' : 'Room not found, or the connection could not be made'));
  }
}
/* чужой профиль проверяется: длина имени, цвет, картинка */
function cleanProf(p) {
  p = p && typeof p === 'object' ? p : {};
  return {
    name: String(p.name || '').slice(0, 20) || tr('Listener'),
    col: /^#[0-9a-f]{6}$/i.test(p.col || '') ? p.col : '#8b5cf6',
    av: typeof p.av === 'string' && p.av.length < 60000 && /^data:image\/(jpeg|png|webp);base64,/.test(p.av) ? p.av : '',
    bio: String(p.bio || '').slice(0, 160),
    genre: String(p.genre || '').slice(0, 32),
    bd: Array.isArray(p.bd) && window.__fxReady ? p.bd.filter(k => BADGES.some(b => b[0] === k)).slice(0, 20) : [],
    h: /^[a-z0-9_.]{3,20}$/.test(p.h || '') ? p.h : '',
    /* рамку основателя себе так не присвоить */
    frame: FRAMES[p.frame] && p.frame !== 'founder' ? p.frame : ''
  };
}
/* пришло сообщение от участника комнаты */
function togData(p, d) {
  if (!T) return;
  if (typeof d !== 'string') {
    if (window.__fxReady && togBin(p, d)) return;
    if (T.rx && T.role === 'guest') {
      T.rx.parts.push(d);
      T.rx.got += d.byteLength;
      togNowDraw();
    }
    return;
  }
  let m;
  try {
    m = JSON.parse(d);
  } catch (e) {
    return;
  }
  if (!m || typeof m !== 'object') return;
  if (window.__fxReady && togData2(p, m)) return;
  if (T.role === 'host') {
    if (m.t === 'hi') {
      const first = !p.ready;
      p.prof = cleanProf(m.p);
      p.ready = true;
      togAll({ t: 'mem', l: togMembers() });
      if (first) {
        dcSend(p, { t: 'chat', l: T.chat.slice(-50) });
        togSendState(p);
        toast(trf('{name} joined', { name: p.prof.name }));
      }
      togRoomDraw();
    } else if (m.t === 'ping') dcSend(p, { t: 'pong', c: m.c, h: Date.now() });
    else if (m.t === 'msg' && p.ready) {
      const x = { from: p.prof.name, col: p.prof.col, text: String(m.text || '').slice(0, 300), ts: Date.now() };
      if (!x.text.trim()) return;
      togChatAdd(x);
      togAll({ t: 'msg', m: x });
    } else if (m.t === 'heart' && p.ready) {
      togHeart(p.prof.col);
      togAll({ t: 'heart', col: p.prof.col }, p.id);
    } else if (m.t === 'need' && p.ready) {
      p.sent.delete(m.key);
      togPushNow();
    }
  } else {
    if (m.t === 'mem') {
      T.members = (Array.isArray(m.l) ? m.l : [])
        .slice(0, 13)
        .map(x => ({ id: String(x.id), host: !!x.host, p: cleanProf(x.p) }));
      togRoomDraw();
      togBarUpd();
    } else if (m.t === 'st') togApply(m.s);
    else if (m.t === 'pong') {
      const now = Date.now(),
        rtt = now - m.c;
      if (rtt >= 0 && rtt < (T.rtt || 1e9)) {
        T.rtt = rtt;
        T.off = m.h + rtt / 2 - now;
        togSync();
      }
    } else if (m.t === 'chat') {
      T.chat = (Array.isArray(m.l) ? m.l : []).map(cleanMsg);
      togChatDraw();
    } else if (m.t === 'msg') togChatAdd(cleanMsg(m.m));
    else if (m.t === 'heart') togHeart(m.col);
    else if (m.t === 'fs') {
      T.rx = { key: String(m.key), size: +m.size || 0, mime: String(m.mime || ''), parts: [], got: 0 };
      togNowDraw();
    } else if (m.t === 'fx') {
      if (T.rx && T.rx.key === m.key) T.rx = null;
    } else if (m.t === 'fe' && T.rx && T.rx.key === m.key) {
      const b = new Blob(T.rx.parts, { type: T.rx.mime || 'audio/mpeg' });
      T.rx = null;
      T.files.set(String(m.key), b);
      while (T.files.size > 3) T.files.delete(T.files.keys().next().value);
      if (T.last && T.last.tr && T.last.tr.key === m.key) togApply(T.last);
      togNowDraw();
    } else if (m.t === 'end') {
      togLeave(true);
      toast(tr('The host closed the room'));
    }
  }
}
/* чужое сообщение проверяется перед показом */
const cleanMsg = x => ({
  from: String((x && x.from) || '').slice(0, 20),
  col: /^#[0-9a-f]{6}$/i.test((x && x.col) || '') ? x.col : '#8b5cf6',
  text: String((x && x.text) || '').slice(0, 300),
  ...(x && typeof x.stk === 'string' && STKR[x.stk] ? { stk: x.stk } : {}),
  ts: +(x && x.ts) || Date.now()
});
/* ведущий: что играет сейчас */
function togState() {
  const t = queue[idx];
  if (!t) return { tr: null, at: Date.now() };
  const radio = !!t.radio;
  let src = null;
  if (t.stream && !/^blob:/.test(t.stream)) src = t.stream;
  const key = t.tg ? t.tgk : src ? 'u:' + src : 'f:' + t.id + ':' + (t.size || 0),
    el = radioFb ? ra : a;
  return {
    tr: {
      key,
      name: String(t.name || ''),
      artist: String(t.artist || ''),
      cover: t.cover && t.cover.length < 110000 ? t.cover : null,
      src,
      radio,
      dur: t.dur || 0,
      ly: String(t.lyrics || '').slice(0, 20000)
    },
    pos: radio ? 0 : a.currentTime || 0,
    playing: !!el.getAttribute('src') && !el.paused,
    rate: a.playbackRate || 1,
    at: Date.now()
  };
}
function togPush() {
  if (!T || T.role !== 'host') return;
  clearTimeout(T.pt);
  T.pt = setTimeout(togPushNow, 150);
}
async function togPushNow() {
  if (!T || T.role !== 'host') return;
  const st = togState();
  T.cur = st.tr && st.tr.key;
  togAll({ t: 'st', s: st });
  togNowDraw();
  const t = queue[idx];
  if (!st.tr || st.tr.src || st.tr.radio || !t) return;
  let b = t.blob || null;
  if (!b)
    try {
      b = await getBlob(t.id);
    } catch (e) {}
  if (!b || !T || T.cur !== st.tr.key) return;
  if (b.size > 150 * 1048576) {
    if (!T.big) {
      T.big = 1;
      toast(tr('This file is too large to send to the room'));
    }
    return;
  }
  T.peers.forEach(p => {
    if (p.ready) togSendFile(p, st.tr.key, b);
  });
}
function togSendState(p) {
  const st = togState();
  dcSend(p, { t: 'st', s: st });
  togPushNow();
}
function togSendFile(p, key, blob, alive) {
  alive = alive || (() => !!T && T.cur === key);
  if (p.sent.has(key)) return;
  p.sent.add(key);
  p.q = (p.q || Promise.resolve())
    .then(async () => {
      const dc = p.dc;
      if (!dc || dc.readyState !== 'open' || !alive()) {
        p.sent.delete(key);
        return;
      }
      dc.send(JSON.stringify({ t: 'fs', key, size: blob.size, mime: blob.type }));
      const CH = 16384;
      dc.bufferedAmountLowThreshold = 262144;
      for (let o = 0; o < blob.size; o += CH) {
        if (dc.readyState !== 'open') return;
        if (!alive()) {
          dcSend(p, { t: 'fx', key });
          p.sent.delete(key);
          return;
        }
        if (dc.bufferedAmount > 1048576)
          await new Promise(r => {
            const f = () => {
                dc.removeEventListener('bufferedamountlow', f);
                clearTimeout(w);
                r();
              },
              w = setTimeout(f, 4000);
            dc.addEventListener('bufferedamountlow', f);
          });
        dc.send(await blob.slice(o, o + CH).arrayBuffer());
      }
      dcSend(p, { t: 'fe', key });
    })
    .catch(() => {
      p.sent.delete(key);
    });
}
/* гость: повторяет за ведущим */
async function togApply(st) {
  if (!togGuest() || !st || typeof st !== 'object') return;
  T.last = st;
  togNowDraw();
  if (T.hold) {
    togBarUpd();
    return;
  }
  const tr0 = st.tr;
  if (!tr0 || !tr0.key) {
    return;
  }
  const k = String(tr0.key),
    cur = queue[idx];
  if (!cur || !cur.tg || cur.tgk !== k) {
    let src = typeof tr0.src === 'string' && /^https?:\/\//.test(tr0.src) ? tr0.src : null;
    if (!src) {
      const b = T.files.get(k);
      if (!b) {
        T.want = k;
        return;
      }
      src = URL.createObjectURL(b);
    }
    const t = {
      id: 'tg:' + k,
      tg: 1,
      tgk: k,
      name: String(tr0.name || '').slice(0, 200),
      artist: String(tr0.artist || '').slice(0, 200),
      album: '',
      cover: typeof tr0.cover === 'string' && /^data:image\//.test(tr0.cover) ? tr0.cover : null,
      stream: src,
      radio: !!tr0.radio,
      dur: +tr0.dur || 0,
      size: 0,
      lyrics: String(tr0.ly || '')
    };
    T.applyAt = Date.now();
    queue = [t];
    idx = 0;
    uq = [];
    await play(0);
    if (!T) return;
  }
  togSync();
}
a.addEventListener('pause', () => {
  if (togGuest() && !T.hold && Date.now() - (T.applyAt || 0) > 900 && !a.ended && queue[idx] && queue[idx].tg) {
    if (T.allow) togCtl('pause');
    else {
      T.hold = 'pause';
      togBarUpd();
    }
  }
});
a.addEventListener('play', () => {
  if (togGuest() && T.hold === 'pause' && Date.now() - (T.applyAt || 0) > 900) {
    T.hold = false;
    togBarUpd();
    togApply(T.last);
  }
});
['play', 'pause', 'seeked', 'ratechange', 'loadedmetadata'].forEach(ev => a.addEventListener(ev, togPush));
['play', 'pause'].forEach(ev => ra.addEventListener(ev, togPush));
setInterval(() => {
  if (T && T.role === 'host' && isPlaying()) togAll({ t: 'st', s: togState() });
}, 4000);
function togBack() {
  if (!togGuest()) return;
  T.hold = false;
  togBarUpd();
  const l = T.last;
  if (l) togApply(l);
}
/* комнаты */
async function togHost() {
  if (T) return;
  togSet('wait');
  let ws = null,
    code = '';
  for (let n = 0; n < 4 && !ws; n++) {
    code = togCode();
    try {
      ws = await sigOpen('voxelify-' + code.toLowerCase());
    } catch (e) {
      if (e.message !== 'ID-TAKEN') {
        togFail('net');
        return;
      }
    }
  }
  if (!ws) {
    togFail('net');
    return;
  }
  T = { role: 'host', code, ws, peers: new Map(), chat: [], files: new Map(), off: 0, sug: [], allow: false };
  togSet('room');
  togPush();
  badgeFlag('dj');
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
}
/* войти в комнату по коду */
async function togJoin(code) {
  code = String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (code.length < 4) {
    toast(tr('Enter the room code'));
    return;
  }
  if (T) return;
  togSet('wait');
  const me = 'voxelify-g-' + Math.random().toString(36).slice(2, 12);
  let ws;
  try {
    ws = await sigOpen(me);
  } catch (e) {
    togFail('net');
    return;
  }
  T = {
    role: 'guest',
    code,
    ws,
    me,
    host: 'voxelify-' + code.toLowerCase(),
    peers: new Map(),
    chat: [],
    files: new Map(),
    off: 0,
    members: [],
    hold: false
  };
  togPeer(T.host, true);
  T.jt = setTimeout(() => {
    if (togGuest() && !T.joined) togFail('notfound');
  }, 20000);
  togSet('room');
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
}
function togFail(why) {
  if (T) togLeave(true);
  togSet('idle');
  toast(
    tr(
      why === 'notfound'
        ? 'Room not found, or the connection could not be made'
        : 'Couldn’t reach the connection server. Check the internet and try again.'
    )
  );
}
/* выйти из комнаты. Ниже дополнена 2 раза, все места: node tools/where.js togLeave */
function togLeave(quiet) {
  if (!T) return;
  const was = T;
  T = null;
  if (was.role === 'host') {
    const s = JSON.stringify({ t: 'end' });
    was.peers.forEach(p => {
      try {
        p.dc && p.dc.readyState === 'open' && p.dc.send(s);
      } catch (e) {}
    });
  }
  setTimeout(() => {
    was.peers.forEach(p => {
      try {
        p.dc && p.dc.close();
      } catch (e) {}
      try {
        p.pc.close();
      } catch (e) {}
    });
  }, 300);
  clearTimeout(was.jt);
  clearInterval(was.pi);
  clearTimeout(was.pt);
  try {
    clearInterval(was.ws._hb);
    was.ws.close();
  } catch (e) {}
  if (was.role === 'guest' && queue[idx] && queue[idx].tg) {
    a.pause();
    ra.pause();
  }
  togSet('idle');
  togBarUpd();
  if (!quiet) toast(tr(was.role === 'host' ? 'Room closed' : 'You left the room'));
}
/* ссылка-приглашение */
function togLink() {
  return location.origin + location.pathname + '#join=' + (T ? T.code : '');
}
/* окно */
var togView = 'idle';
function togSet(v) {
  togView = v;
  togDraw();
  togBarUpd();
  if (!$('prof').hidden) profDraw();
}
function togOpen(code) {
  togDraw();
  if (code && !T) {
    const i = $('tgcode');
    if (i) i.value = code;
  }
  showAnim($('tog'));
}
/* окно «Слушать вместе». Ниже дополнена 2 раза, все места: node tools/where.js togDraw */
function togDraw() {
  const b = $('togb');
  if (!b) return;
  if (!T && togView !== 'wait') {
    const p = profPub();
    b.innerHTML = `<div class="tghero"><span class="tgic">${ico('users')}</span><p>${esc(tr('Create a room and send the link to friends. Everyone hears the same music at the same moment, each on their own phone or computer. There is a chat too.'))}</p></div>
 <div class="tgme">${avHtml(p, 40)}<div><b>${esc(p.name)}</b><small>${esc(tr('This is how others will see you'))}</small></div><button class="tg" id="tgprof">${esc(tr('Edit profile'))}</button></div>
 <button class="tgbig" id="tgnew">${ico('plus')} ${esc(tr('Create a room'))}</button>
 <div class="tgor"><span>${esc(tr('or join a friend'))}</span></div>
 <div class="rb tgjoin"><input id="tgcode" class="num txt" placeholder="${esc(tr('Room code'))}" aria-label="${esc(tr('Room code'))}" maxlength="8" autocomplete="off" autocapitalize="characters"><button id="tgjoin">${esc(tr('Join'))}</button></div>
 <small class="hint">${esc(tr('Devices connect directly to each other. Only the first handshake goes through the free public PeerJS server; music and messages go straight to your friends. Your files are sent to guests only while the room is open and are not saved on their devices.'))}</small>
 <small class="hint">${esc(tr('If a friend can’t connect, try another network: some mobile operators and work Wi-Fi block direct connections. On a phone, keep the app open: a locked phone may drop the room.'))}</small>`;
    return;
  }
  if (togView === 'wait' && !T) {
    b.innerHTML = `<div class="tgwait"><span class="spin"></span>${esc(tr('Connecting…'))}</div>`;
    return;
  }
  const host = T.role === 'host';
  b.innerHTML = `<div class="tgcodebox">${
    host
      ? `<small>${esc(tr('Room code'))}</small><b class="tgcd">${esc(T.code)}</b><div class="rb"><button class="tg" id="tgcopy">${ico('copy')} ${esc(tr('Copy link'))}</button><button class="tg" id="tgshare">${ico('share')} ${esc(tr('Share'))}</button></div><small class="hint">${esc(tr('Send the link or the code to friends. You choose the music: guests hear what you play.'))}</small><button class="tg${T.allow ? ' on' : ''}" id="tgallow" aria-pressed="${!!T.allow}">${esc(tr('Allow everyone to control'))}</button><small class="hint">${esc(tr('Pause, seek and switch tracks for everyone. Each person keeps their own volume.'))}</small>`
      : `<small>${esc(tr('Room code'))}</small><b class="tgcd">${esc(T.code)}</b><small class="hint" id="tgwho"></small>`
  }</div>
 <div class="tgnow" id="tgnow"></div><h3 class="sgh" id="tgsugh" hidden>${esc(tr('Requests'))}</h3><div id="tgsug" hidden></div><h3 class="sgh" id="tgmh"></h3><div class="tgmem" id="tgmem"></div>
 <h3 class="sgh">${esc(tr('Chat'))}</h3><div id="tgchat" role="log"></div>
 <div class="rb tgsay"><input id="tgmsg" class="num txt" maxlength="300" placeholder="${esc(tr('Message'))}" aria-label="${esc(tr('Message'))}" autocomplete="off"><button id="tgsend" aria-label="${esc(tr('Send'))}">${ico('send')}</button><button class="g" id="tgheart" aria-label="${esc(tr('Send a heart'))}">${ico('heart')}</button></div>
 <div class="set-actions"><button class="cancel" id="tgleave">${esc(tr(host ? 'Close the room' : 'Leave the room'))}</button></div>`;
  togRoomDraw();
  togChatDraw();
}
/* комната: люди, трек, чат. Ниже дополнена 4 раза, все места: node tools/where.js togRoomDraw */
function togRoomDraw() {
  if (!T || !$('tgmem')) return;
  const l = T.role === 'host' ? togMembers() : T.members || [],
    me = T.role === 'host' ? 'host' : T.me;
  $('tgmh').textContent = tr('In the room') + ' · ' + Math.max(1, l.length);
  $('tgmem').innerHTML = l.length
    ? l
        .map(
          m =>
            `<div class="tgm">${window.__accReady ? avFr(m.p, 38) : avHtml(m.p, 38)}<div class="tgmi"><b>${esc(m.p.name)}${m.host ? ` <span class="tgb">${esc(tr('host'))}</span>` : ''}${m.id === me ? ` <span class="tgb you">${esc(tr('you'))}</span>` : ''}${
              (m.p.bd || []).length
                ? `<span class="tgbd" title="${esc((m.p.bd || []).map(k => tr((BADGES.find(b => b[0] === k) || [])[2] || '')).join(', '))}">${(
                    m.p.bd || []
                  )
                    .slice(-5)
                    .map(k => ico((BADGES.find(b => b[0] === k) || [])[1] || 'award'))
                    .join('')}</span>`
                : ''
            }</b>${m.p.h || m.p.genre || m.p.bio ? `<small>${esc([m.p.h ? '@' + m.p.h : '', m.p.genre, m.p.bio].filter(Boolean).join(' · '))}</small>` : ''}</div></div>`
        )
        .join('')
    : `<p class="hint">${esc(tr(T.joined ? 'Loading…' : 'Connecting…'))}</p>`;
  if (window.__fxReady) togSugDraw();
  if ($('tgwho'))
    $('tgwho').textContent = T.joined ? trf('{name} chooses the music', { name: togHostName() }) : tr('Connecting…');
  togNowDraw();
}
/* что играет в комнате */
function togNowDraw() {
  if (!T || !$('tgnow')) return;
  let h = '';
  if (T.role === 'guest' && T.rx && T.rx.size) {
    const p = Math.min(100, Math.round((T.rx.got / T.rx.size) * 100));
    h = `<div class="tgrx"><span>${esc(tr('Receiving the track…'))} ${p}%</span><i style="--p:${p}%"></i></div>`;
  }
  const s = T.role === 'host' ? togState() : T.last;
  if (s && s.tr)
    h =
      `<div class="tgnr"><span class="tgcv">${cover({ name: s.tr.name, cover: s.tr.cover }, 44)}</span><div><b>${esc(s.tr.name)}</b><small>${esc(s.tr.artist || (s.tr.radio ? tr('Radio') : ''))}${s.playing ? '' : ' · ' + esc(tr('Paused'))}</small></div></div>` +
      h;
  else
    h =
      `<p class="hint">${esc(tr(T.role === 'host' ? 'Play something: everyone in the room will hear it.' : 'Nothing is playing yet.'))}</p>` +
      h;
  $('tgnow').innerHTML = h;
}
/* написать в чат комнаты */
function togSay() {
  const i = $('tgmsg'),
    v = (i.value || '').trim().slice(0, 300);
  if (!v || !T) return;
  i.value = '';
  if (T.role === 'host') {
    const x = { from: profName(), col: profPub().col, text: v, ts: Date.now() };
    togChatAdd(x);
    togAll({ t: 'msg', m: x });
  } else {
    const p = T.peers.get(T.host);
    if (p) dcSend(p, { t: 'msg', text: v });
  }
}
/* поставить сердечко треку */
function togHeart(col) {
  const fx = $('togfx');
  if (!fx) return;
  const h = document.createElement('span');
  h.className = 'tgh';
  h.style.setProperty('--c', /^#[0-9a-f]{6}$/i.test(col || '') ? col : AC);
  h.style.left = 20 + Math.random() * 60 + '%';
  h.innerHTML = ico('heart');
  fx.appendChild(h);
  setTimeout(() => h.remove(), 2600);
}
function togProfPush() {
  if (!T) return;
  clearTimeout(T.prt);
  T.prt = setTimeout(() => {
    if (!T) return;
    if (T.role === 'host') {
      togAll({ t: 'mem', l: togMembers() });
      togRoomDraw();
    } else {
      const p = T.peers.get(T.host);
      if (p) dcSend(p, { t: 'hi', p: profPub() });
    }
  }, 500);
}
$('togb').addEventListener('click', async e => {
  const id = e.target.closest('button') && e.target.closest('button').id;
  if (!id) return;
  if (id === 'tgnew') togHost();
  else if (id === 'tgjoin') togJoin($('tgcode').value);
  else if (id === 'tgprof') {
    hideAnim($('tog'));
    profOpen();
  } else if (id === 'tgcopy') {
    try {
      await navigator.clipboard.writeText(togLink());
      toast(tr('Link copied'));
    } catch (x) {
      prompt(tr('Copy link'), togLink());
    }
  } else if (id === 'tgshare') {
    try {
      await navigator.share({
        title: 'Voxelify',
        text: trf('Listen to music with me in Voxelify. Room code: {code}', { code: T.code }),
        url: togLink()
      });
    } catch (x) {
      if (!x || x.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(togLink());
          toast(tr('Link copied'));
        } catch (y) {}
      }
    }
  } else if (id === 'tgsend') togSay();
  else if (id === 'tgheart') {
    if (!T) return;
    const c = profPub().col;
    togHeart(c);
    if (T.role === 'host') togAll({ t: 'heart', col: c });
    else {
      const p = T.peers.get(T.host);
      if (p) dcSend(p, { t: 'heart' });
    }
  } else if (id === 'tgleave')
    ask(
      T && T.role === 'host' ? 'Close the room for everyone?' : 'Leave the room?',
      () => togLeave(),
      T && T.role === 'host' ? 'Close the room' : 'Leave the room'
    );
});
$('togb').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (e.target.id === 'tgmsg') {
      e.preventDefault();
      togSay();
    } else if (e.target.id === 'tgcode') {
      e.preventDefault();
      togJoin(e.target.value);
    }
  }
});
$('togx').onclick = () => hideAnim($('tog'));
$('tog').onclick = e => {
  if (e.target === $('tog')) hideAnim($('tog'));
};
/* полоска «вы в комнате» над плеером */
function togBarUpd() {
  const b = $('togbar');
  if (!T) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  const l = T.role === 'host' ? togMembers() : T.members || [];
  let msg =
    T.role === 'host'
      ? trf('Your room {code}', { code: T.code })
      : !T.joined
        ? tr('Connecting…')
        : T.hold === 'own'
          ? tr('You are listening to your own music')
          : T.hold === 'pause'
            ? tr('Paused only for you. Press ▶ to catch up')
            : trf('{name} chooses the music', { name: togHostName() });
  b.innerHTML = `<span class="tgav">${l
    .slice(0, 4)
    .map(m => avHtml(m.p, 24))
    .join(
      ''
    )}</span><span class="tgbt">${ico('users')} ${esc(msg)}</span>${T.hold === 'own' ? `<button class="tg" data-tgback="1">${esc(tr('Back to the room'))}</button>` : ''}<span class="tgn">${Math.max(1, l.length)}</span>`;
}
$('togbar').onclick = e => {
  if (e.target.closest('[data-tgback]')) {
    togBack();
    return;
  }
  togOpen();
};
/* ссылка вида …#join=K7Q2PX открывает экран комнаты с готовым кодом (войти нужно нажатием: звук в браузере включается только после него) */
function takeJoin() {
  const m = location.hash.match(/^#join=([A-Za-z0-9]{4,8})$/);
  if (!m) return;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
  if (T && T.code === m[1].toUpperCase()) return;
  togOpen(m[1].toUpperCase());
}
addEventListener('hashchange', takeJoin);
addEventListener('pagehide', () => {
  if (T) togLeave(true);
});

/* #Будильник: работает, пока приложение открыто */
var alm = { on: false, time: '07:30', days: [], src: 'all', fade: 60, keep: false },
  almAt = null,
  almRinging = false,
  almRamp = 0,
  almSnz = 0,
  almWL = null;
try {
  const v = JSON.parse(localStorage.getItem('voxelify-alarm') || 'null');
  if (v && typeof v === 'object') alm = { ...alm, ...v };
} catch (e) {}
/* запомнить будильник */
function almSave() {
  try {
    localStorage.setItem('voxelify-alarm', JSON.stringify(alm));
  } catch (e) {}
  almAt = almNext();
  almWake();
  almStatus();
}
/* когда прозвенит в следующий раз */
function almNext(from) {
  if (!alm.on) return null;
  const [h, m] = String(alm.time || '07:30')
      .split(':')
      .map(Number),
    now = from || new Date();
  for (let d = 0; d < 9; d++) {
    const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h || 0, m || 0, 0, 0);
    if (x <= now) continue;
    if (alm.days.length && !alm.days.includes(x.getDay())) continue;
    return x;
  }
  return null;
}
async function almWake() {
  const want = alm.on && alm.keep && !document.hidden;
  try {
    if (want && !almWL) {
      almWL = await navigator.wakeLock.request('screen');
      almWL.addEventListener('release', () => {
        almWL = null;
      });
    } else if (!want && almWL) {
      await almWL.release();
      almWL = null;
    }
  } catch (e) {}
}
document.addEventListener('visibilitychange', almWake);
function dayName(d, long) {
  const x = new Date(2024, 0, 7 + d);
  try {
    return x.toLocaleDateString(cfg.lang, { weekday: long ? 'long' : 'short' });
  } catch (e) {
    return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d];
  }
}
function almStatus() {
  const el = $('almst');
  if (!el) return;
  $('almbtn').classList.toggle('on', !!alm.on);
  $('almbtn').setAttribute('aria-pressed', !!alm.on);
  $('almbtn').innerHTML = ico('alarm') + ' ' + esc(tr(alm.on ? 'On' : 'Off'));
  const n = almSnz ? new Date(almSnz) : almAt;
  if (!alm.on && !almSnz) {
    el.textContent = tr('The alarm is off');
    return;
  }
  if (!n) {
    el.textContent = '';
    return;
  }
  const mins = Math.max(0, Math.round((n - Date.now()) / 60000)),
    hh = Math.floor(mins / 60),
    mm = mins % 60,
    tm = n.toLocaleTimeString(cfg.lang, { hour: '2-digit', minute: '2-digit' });
  el.textContent =
    hh >= 24
      ? trf('Next alarm: {day}, {time} (in {d} d {h} h)', {
          day: dayName(n.getDay(), true),
          time: tm,
          d: Math.floor(hh / 24),
          h: hh % 24
        })
      : trf('Next alarm: {day}, {time} (in {h} h {m} min)', { day: dayName(n.getDay(), true), time: tm, h: hh, m: mm });
}
/* окно будильника */
function almDraw() {
  $('almt').value = alm.time;
  const order = [1, 2, 3, 4, 5, 6, 0];
  $('almd').innerHTML = order
    .map(d => `<button class="tg ${alm.days.includes(d) ? 'on' : ''}" data-d="${d}">${esc(dayName(d))}</button>`)
    .join('');
  const src = $('almsrc');
  src.innerHTML = almSrcOpts();
  src.value = [...src.options].some(o => o.value === alm.src) ? alm.src : 'all';
  [...$('almf').children].forEach(b => b.classList.toggle('on', +b.dataset.v === +alm.fade));
  $('almk').classList.toggle('on', !!alm.keep);
  $('almk').setAttribute('aria-pressed', !!alm.keep);
  almStatus();
}
function almOpen() {
  almDraw();
  showAnim($('alm'));
}
$('almx').onclick = () => hideAnim($('alm'));
$('alm').onclick = e => {
  if (e.target === $('alm')) hideAnim($('alm'));
};
$('almbtn').onclick = () => {
  alm.on = !alm.on;
  almSnz = 0;
  almSave();
  almDraw();
  if (alm.on) toast(tr('Alarm on. Keep Voxelify open.'));
};
$('almt').onchange = e => {
  if (/^\d\d:\d\d/.test(e.target.value)) {
    alm.time = e.target.value.slice(0, 5);
    alm.on = true;
    almSave();
    almDraw();
  }
};
$('almd').onclick = e => {
  const b = e.target.closest('[data-d]');
  if (!b) return;
  const d = +b.dataset.d,
    s = new Set(alm.days);
  s.has(d) ? s.delete(d) : s.add(d);
  alm.days = [...s];
  almSave();
  almDraw();
};
$('almsrc').onchange = e => {
  alm.src = e.target.value;
  almSave();
};
$('almf').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  alm.fade = +b.dataset.v;
  almSave();
  almDraw();
};
$('almk').onclick = () => {
  alm.keep = !alm.keep;
  almSave();
  almDraw();
};
$('almtest').onclick = () => {
  hideAnim($('alm'));
  almRing(true);
};
function almSrcOpts() {
  return (
    `<option value="all">${esc(tr('All tracks, shuffled'))}</option><option value="fav">${esc(tr('Favorites'))}</option>` +
    pls.map(p => `<option value="p${p.id}">${esc(tr('Album') + ': ' + p.name)}</option>`).join('') +
    (tracks.length
      ? `<optgroup label="${esc(tr('Track'))}">` +
        tracks
          .slice(0, 500)
          .map(t => `<option value="t${esc(String(t.id))}">${esc((t.artist ? t.artist + ' — ' : '') + (t.name || ''))}</option>`)
          .join('') +
        '</optgroup>'
      : '')
  );
}
function almList() {
  if (/^t./.test(alm.src)) {
    const t = tracks.find(x => 't' + x.id === alm.src);
    if (t) return [t, ...tracks.filter(x => x !== t).sort(() => Math.random() - 0.5)];
  }
  let l = alm.src === 'fav' ? tracks.filter(t => favs.has(t.id)) : /^p\d+$/.test(alm.src) ? plTracks(+alm.src.slice(1)) : tracks;
  if (!l.length) l = tracks;
  return l.slice().sort(() => Math.random() - 0.5);
}
var almOsc = null;
function almBeep() {
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(),
      g = c.createGain();
    g.gain.value = 0;
    g.connect(c.destination);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = 880;
    o.connect(g);
    o.start();
    const t0 = c.currentTime;
    for (let i = 0; i < 120; i++) {
      const s = t0 + i * 1.2;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(Math.min(0.35, 0.05 + i * 0.01), s + 0.05);
      g.gain.linearRampToValueAtTime(0, s + 0.45);
    }
    almOsc = c;
  } catch (e) {}
}
/* звонок: музыка с плавно растущей громкостью */
async function almRing(test) {
  if (almRinging) return;
  almRinging = true;
  almSnz = 0;
  const now = new Date();
  $('almrt').textContent = now.toLocaleTimeString(cfg.lang, { hour: '2-digit', minute: '2-digit' });
  showAnim($('almr'));
  if (togGuest()) togLeave(true);
  const l = almList();
  if (l.length) {
    queue = l;
    uq = [];
    a.volume = 0;
    ra.volume = 0;
    await play(0);
    const t0 = Date.now(),
      f = (+alm.fade || 0) * 1000;
    clearInterval(almRamp);
    almRamp = setInterval(() => {
      const k = f ? Math.min(1, (Date.now() - t0) / f) : 1;
      a.volume = vol * k;
      ra.volume = vol * k;
      if (k >= 1) clearInterval(almRamp);
    }, 250);
    if (a.paused && !radioFb) almBeep();
  } else almBeep();
}
/* выключить или отложить */
function almEnd(how) {
  clearInterval(almRamp);
  a.volume = vol;
  ra.volume = vol;
  if (almOsc) {
    try {
      almOsc.close();
    } catch (e) {}
    almOsc = null;
  }
  almRinging = false;
  hideAnim($('almr'));
  if (how !== 'keep') {
    a.pause();
    ra.pause();
  }
  if (how === 'snooze') {
    almSnz = Date.now() + 600000;
    toast(tr('Snoozed for 10 minutes'));
  }
  almAt = almNext();
  almStatus();
}
$('almsn').onclick = () => almEnd('snooze');
$('almstop').onclick = () => almEnd('stop');
$('almkeep').onclick = () => almEnd('keep');
/* раз в несколько секунд проверяет, не пора ли звонить */
function almTick() {
  if (almRinging) return;
  const now = Date.now();
  if (almSnz && now >= almSnz) {
    if (now - almSnz < 15 * 60000) {
      almRing();
      return;
    }
    almSnz = 0;
  }
  if (alm.on && almAt && now >= +almAt) {
    const late = now - almAt;
    almAt = almNext(new Date(now + 1000));
    if (late < 15 * 60000) almRing();
  }
}
almAt = almNext();
setInterval(almTick, 5000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) almTick();
});
almWake();

/* будильник прямо в таймере сна: время, включение и что играть; «Дни» открывает полный */
function slAlmDraw() {
  const t = $('slat');
  if (!t) return;
  t.value = alm.time;
  const b = $('slab');
  b.classList.toggle('on', !!alm.on);
  b.setAttribute('aria-pressed', !!alm.on);
  b.textContent = tr(alm.on ? 'On' : 'Off');
  const s = $('slasrc');
  s.innerHTML = almSrcOpts();
  s.value = [...s.options].some(o => o.value === alm.src) ? alm.src : 'all';
}
$('slp').addEventListener('click', slAlmDraw);
$('slat').onchange = e => {
  if (/^\d\d:\d\d/.test(e.target.value)) {
    alm.time = e.target.value.slice(0, 5);
    alm.on = true;
    almSave();
    slAlmDraw();
  }
};
$('slab').onclick = () => {
  alm.on = !alm.on;
  almSnz = 0;
  almSave();
  slAlmDraw();
  if (alm.on) toast(tr('Alarm on. Keep Voxelify open.'));
};
$('slasrc').onchange = e => {
  alm.src = e.target.value;
  almSave();
};
$('almx').addEventListener('click', () => {
  if (!$('sl').hidden) slAlmDraw();
});

/* #Плейлисты M3U (AIMP, VLC, Winamp, foobar2000) */
function m3uExport(pid) {
  const p = plById(pid);
  if (!p) return;
  const l = plTracks(pid);
  if (!l.length) {
    toast(tr('This album is empty. Open a track’s menu and choose “Add to album”.'));
    return;
  }
  const ln = ['#EXTM3U', '#PLAYLIST:' + p.name];
  for (const t of l) {
    ln.push(`#EXTINF:${t.dur ? Math.round(t.dur) : -1},${t.artist ? t.artist + ' - ' : ''}${t.name}`);
    ln.push(t.srcu || (t.stream && !/^blob:/.test(t.stream) ? t.stream : '') || t.fn || t.name + '.' + extOf(t));
  }
  const u = URL.createObjectURL(new Blob(['\ufeff' + ln.join('\r\n') + '\r\n'], { type: 'audio/x-mpegurl' })),
    el = document.createElement('a');
  el.href = u;
  el.download = (p.name.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'album') + '.m3u8';
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
  toast(tr('Playlist saved. Keep it in the same folder as the music files.'));
}
async function m3uImport(f) {
  let txt = '';
  try {
    txt = await f.text();
  } catch (e) {
    return;
  }
  txt = txt.replace(/^\ufeff/, '');
  let name = f.name.replace(/\.m3u8?$/i, ''),
    ex = null;
  const items = [];
  for (let ln of txt.split(/\r?\n/)) {
    ln = ln.trim();
    if (!ln) continue;
    if (/^#PLAYLIST:/i.test(ln)) {
      name = ln.slice(10).trim() || name;
      continue;
    }
    if (/^#EXTINF:/i.test(ln)) {
      ex = ln.replace(/^#EXTINF:[^,]*,?/i, '').trim();
      continue;
    }
    if (ln[0] === '#') continue;
    items.push({ path: ln, title: ex });
    ex = null;
  }
  if (!items.length) {
    toast(tr('No tracks found in this playlist'));
    return;
  }
  const base = s => {
      let x = String(s).split(/[\\/]/).pop() || '';
      try {
        x = decodeURIComponent(x);
      } catch (e) {}
      return norm(x.replace(/\.[a-z0-9]{2,5}$/i, ''));
    },
    ids = [];
  for (const it of items) {
    const b = base(it.path),
      ti = it.title ? norm(it.title) : '';
    const t =
      tracks.find(x => x.srcu && x.srcu === it.path) ||
      tracks.find(x => x.fn && base(x.fn) === b) ||
      tracks.find(x => norm(x.name) === b) ||
      (ti ? tracks.find(x => norm((x.artist ? x.artist + ' - ' : '') + x.name) === ti || norm(x.name) === ti) : null);
    if (t && !ids.includes(t.id)) ids.push(t.id);
  }
  if (!ids.length) {
    toast(
      trf('None of the {n} tracks are in your library yet. Add the music files first, then import the playlist again.', {
        n: items.length
      })
    );
    return;
  }
  const p = plNew(name || tr('New album'));
  if (!p) return;
  p.ids = ids;
  savePl();
  openAlbums();
  toast(trf('Album “{name}”: found {a} of {b} tracks', { name: p.name, a: ids.length, b: items.length }));
}
$('m3uf').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) m3uImport(f);
};

/* #Зимнее настроение: снег и гирлянда, само с 15 декабря по 15 января */
var snowC = null,
  snowF = [],
  snowOn = false,
  snowLast = 0;
function winterSeason(d) {
  d = d || new Date();
  const m = d.getMonth(),
    x = d.getDate();
  return (m === 11 && x >= 15) || (m === 0 && x <= 15);
}
function winterUpd() {
  const on = winterWant() && !SAVER && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.documentElement.classList.toggle('winter', winterWant());
  if (on === snowOn) return;
  snowOn = on;
  if (window.vfxSet) vfxSet(); // снег темы Snowify уступает место зимнему и возвращается после него
  if (on) {
    if (!snowC) {
      snowC = document.createElement('canvas');
      snowC.id = 'snowc';
      snowC.setAttribute('aria-hidden', 'true');
      document.body.appendChild(snowC);
    }
    snowC.hidden = false;
    snowSize();
    requestAnimationFrame(snowLoop);
  } else if (snowC) {
    snowC.hidden = true;
  }
}
function snowSize() {
  if (!snowC) return;
  const r = Math.min(2, devicePixelRatio || 1);
  snowC.width = innerWidth * r;
  snowC.height = innerHeight * r;
  snowC._r = r;
  const n = Math.round(Math.min(110, (innerWidth * innerHeight) / 14000));
  while (snowF.length < n)
    snowF.push({
      x: Math.random(),
      y: Math.random(),
      s: 0.6 + Math.random() * 1.9,
      v: 0.25 + Math.random() * 0.7,
      w: Math.random() * 6.28
    });
  snowF.length = n;
}
addEventListener('resize', () => {
  if (snowOn) snowSize();
});
function snowLoop(t) {
  if (!snowOn) return;
  requestAnimationFrame(snowLoop);
  if (document.hidden) return;
  const dt = Math.min(50, t - (snowLast || t));
  snowLast = t;
  const c = snowC,
    x = c.getContext('2d'),
    W = c.width,
    H = c.height,
    r = c._r || 1;
  x.clearRect(0, 0, W, H);
  x.fillStyle = cfg.theme === 'light' ? 'rgba(140,170,210,.75)' : 'rgba(255,255,255,.85)';
  for (const f of snowF) {
    f.y += ((f.v * dt) / 9000) * (1 + f.s * 0.3);
    f.w += dt / 1400;
    f.x += (Math.sin(f.w) * 0.00025 * dt) / 16;
    if (f.y > 1.02) {
      f.y = -0.02;
      f.x = Math.random();
    }
    if (f.x < -0.02) f.x = 1.01;
    if (f.x > 1.02) f.x = -0.01;
    x.globalAlpha = 0.35 + f.s * 0.3;
    x.beginPath();
    x.arc(f.x * W, f.y * H, f.s * r * 1.3, 0, 6.283);
    x.fill();
  }
  x.globalAlpha = 1;
}

appReady.catch(() => {}).then(takeJoin);

/* #Галерея тем: категории и «Удиви меня» */
var stCat = 'all';
const TPLN = {
    fire: 'Fire',
    water: 'Water',
    rain: 'Rain',
    snow: 'Snow',
    forest: 'Forest',
    space: 'Space',
    aurora: 'Aurora',
    sakura: 'Sakura',
    synth: 'Synthwave',
    matrix: 'Matrix',
    lava: 'Lava lamp'
  },
  SKN = { voxel: 'Voxel', glass: 'Glass', terminal: 'Terminal', pixel: 'Pixel', flat: 'Flat' },
  FNN = { sys: '', round: 'Rounded', serif: 'Serif', mono: 'Monospace' };
const STCATS = [
  ['all', 'All'],
  ['dark', 'Dark'],
  ['light', 'Light'],
  ['neon', 'Neon'],
  ['nature', 'Nature'],
  ['retro', 'Retro'],
  ['pastel', 'Pastel'],
  ['season', 'Holidays'],
  ['code', 'Code editors']
];
function presetsUI() {
  const ks = Object.keys(STYLES).filter(k => stCat === 'all' || STCAT[k] === stCat);
  $('stcats').innerHTML =
    STCATS.map(([k, n]) => `<button class="tg ${k === stCat ? 'on' : ''}" data-sc="${k}">${esc(tr(n))}</button>`).join('') +
    `<button class="tg strnd" data-sc="rnd">${ico('shuffle')} ${esc(tr('Surprise me'))}</button>`;
  $('presets').innerHTML = ks
    .map(k => {
      const [n, v] = STYLES[k],
        bg = v.bgc || (v.theme === 'light' ? '#f4f1fb' : '#0d0718');
      return `<button class="pst" data-st="${k}" style="--pa:${v.acc};--pb:${bg}"><span class="psw${v.rainbow ? ' rb' : ''}"></span><span class="pstn">${esc(tr(n))}<small>${esc([v.bgtpl ? tr(TPLN[v.bgtpl] || '') : '', tr(SKN[v.skin] || ''), tr(FNN[v.font] || '')].filter(Boolean).join(' · '))}</small></span></button>`;
    })
    .join('');
  $('stcnt').textContent = trf('{n} themes', { n: ks.length });
}
$('stcats').onclick = e => {
  const b = e.target.closest('[data-sc]');
  if (!b) return;
  if (b.dataset.sc === 'rnd') {
    const ks = Object.keys(STYLES).filter(k => stCat === 'all' || STCAT[k] === stCat);
    const k = ks[Math.floor(Math.random() * ks.length)];
    Object.assign(cfg, { nfx: '' }, STYLES[k][1]);
    clampCfg();
    restyle();
    toast(tr(STYLES[k][0]));
    return;
  }
  stCat = b.dataset.sc;
  presetsUI();
};

mebUpd();
window.__winReady = 1;
winterUpd();
window.__togReady = 1;
