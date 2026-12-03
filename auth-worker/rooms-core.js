// Private rooms for 2–3 people: the logic of one room. The same code runs on Cloudflare (Durable Object) and on the local server.
// The server only introduces the devices (WebRTC signals), keeps the room's short chat and the list of people. Voice and screen go device to device.
export const MAX = 3, GRACE = 30000, EMPTY_TTL = 10 * 60000, CHAT_MAX = 200, NAME_MAX = 32, TEXT_MAX = 2000, SIGNAL_MAX = 64000;
export const newState = now => ({ v: 1, created: now, pids: {}, chat: [], sharer: '', seq: 0, ever: false });
const INVIS = new RegExp('[' + String.fromCharCode(0x200b) + '-' + String.fromCharCode(0x200f) + String.fromCharCode(0x2028) + '-' + String.fromCharCode(0x202e) + ']', 'g');
const cleanName = s => String(s == null ? '' : s).replace(/[\x00-\x1f\x7f]/g, '').replace(INVIS, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const rnd = n => { const b = new Uint8Array(n); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const newRoomId = () => rnd(16);          // 128 bits: the link is the key, it cannot be guessed
export const ROOM_RE = /^[A-Za-z0-9_-]{22}$/;

// io: { send(conn, obj), close(conn, code), now(), save(), schedule(at|0), kill() }
export class RoomCore {
  constructor(state, io) { this.s = state; this.io = io; this.conns = new Map(); this.rate = new Map(); }
  pub(pid) { const p = this.s.pids[pid]; return p && { pid, name: p.name, mic: !!p.mic, on: !!p.on }; }
  count() { return Object.keys(this.s.pids).length; }     // people in the call and people who may still come back
  connOf(pid) { for (const [c, p] of this.conns) if (p === pid) return c; return null; }
  bcast(o, except) { for (const [c] of this.conns) if (c !== except) this.io.send(c, o); }
  check(pid, sk) { const p = this.s.pids[pid]; return !!(p && sk && p.sk === sk); }
  msg(conn, raw) {
    if (this.dead) return;
    if (typeof raw !== 'string' || raw.length > SIGNAL_MAX) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'join') return this.join(conn, m);
    const pid = this.conns.get(conn); if (!pid) return this.io.send(conn, { t: 'error', e: 'not-joined' });
    const p = this.s.pids[pid]; if (!p) return;
    switch (m.t) {
      case 'signal': { const to = String(m.to || ''); if (to === pid || !this.s.pids[to]) return; const c = this.connOf(to); if (c) this.io.send(c, { t: 'signal', from: pid, data: m.data }); return; }
      case 'chat': {
        const text = String(m.text == null ? '' : m.text).replace(/\r\n?/g, '\n').trim().slice(0, TEXT_MAX); if (!text) return;
        const now = this.io.now(), r = (this.rate.get(pid) || []).filter(t => now - t < 10000); if (r.length >= 12) return this.io.send(conn, { t: 'error', e: 'slow' }); r.push(now); this.rate.set(pid, r);
        const msg = { id: ++this.s.seq, pid, name: p.name, text, at: now }; this.s.chat.push(msg); if (this.s.chat.length > CHAT_MAX) this.s.chat.splice(0, this.s.chat.length - CHAT_MAX);
        this.bcast({ t: 'chat', msg }); this.io.save(); return;
      }
      case 'mic': { p.mic = !!m.on; this.bcast({ t: 'peer', peer: this.pub(pid) }); this.io.save(); return; }
      case 'share': {
        if (m.on) { if (this.s.sharer && this.s.sharer !== pid) return this.io.send(conn, { t: 'share-busy', pid: this.s.sharer }); this.s.sharer = pid; }
        else if (this.s.sharer === pid) this.s.sharer = ''; else return;
        this.bcast({ t: 'sharer', pid: this.s.sharer }); this.io.save(); return;
      }
      case 'pad': {                                // a soundpad press: only its name travels; everyone plays it at their own volume
        const k = String(m.k || ''); if (!/^[a-z]{2,16}$/.test(k)) return;
        const now = this.io.now(); if (now - (p.padAt || 0) < 300) return; p.padAt = now;
        this.bcast({ t: 'pad', from: pid, k }, conn); return;
      }
      case 'leave': this.remove(pid); this.io.close(conn, 1000); return;
      case 'ping': this.io.send(conn, { t: 'pong' }); return;
    }
  }
  join(conn, m) {
    if (this.conns.has(conn)) return;
    const name = cleanName(m.name); if (!name) return this.io.send(conn, { t: 'error', e: 'name' });
    this.sweep();
    let pid = '', back = false;
    if (typeof m.sk === 'string' && m.sk) pid = Object.keys(this.s.pids).find(k => this.s.pids[k].sk === m.sk) || '';
    if (pid) {                                    // the same person comes back (refresh, short drop): same place, never twice
      back = true; const old = this.connOf(pid); if (old) { this.conns.delete(old); this.io.close(old, 4001); }
      Object.assign(this.s.pids[pid], { on: true, away: 0, name, mic: false });
    } else {
      if (this.count() >= MAX) { this.io.send(conn, { t: 'full', max: MAX }); this.io.close(conn, 4003); return; }
      do pid = rnd(6); while (this.s.pids[pid]);
      this.s.pids[pid] = { name, sk: rnd(18), mic: false, on: true, away: 0, at: this.io.now() };
    }
    if (this.s.sharer === pid) this.s.sharer = '';
    this.s.ever = true; this.conns.set(conn, pid);
    const me = this.s.pids[pid];
    this.io.send(conn, { t: 'joined', you: { pid, sk: me.sk, name: me.name }, peers: Object.keys(this.s.pids).filter(k => k !== pid).map(k => this.pub(k)), chat: this.s.chat, sharer: this.s.sharer, max: MAX });
    this.bcast({ t: back ? 'peer-reset' : 'peer-join', peer: this.pub(pid) }, conn);
    this.io.save(); this.plan();
  }
  closed(conn) {                                   // the socket dropped: keep the place for GRACE ms
    const pid = this.conns.get(conn); if (!pid) return; this.conns.delete(conn);
    const p = this.s.pids[pid]; if (!p) return;
    p.on = false; p.away = this.io.now() + (this.io.grace || GRACE); p.mic = false;
    if (this.s.sharer === pid) { this.s.sharer = ''; this.bcast({ t: 'sharer', pid: '' }); }
    this.bcast({ t: 'peer', peer: this.pub(pid) }); this.io.save(); this.plan();
  }
  remove(pid) {
    if (!this.s.pids[pid]) return; delete this.s.pids[pid]; this.rate.delete(pid);
    const c = this.connOf(pid); if (c) this.conns.delete(c);
    if (this.s.sharer === pid) { this.s.sharer = ''; this.bcast({ t: 'sharer', pid: '' }); }
    this.bcast({ t: 'peer-leave', pid });
    if (!this.count()) { this.dead = true; return this.io.kill(); }      // everybody left: the room and its chat are deleted
    this.io.save(); this.plan();
  }
  sweep() { if (this.dead) return; const n = this.io.now(); for (const [k, p] of Object.entries(this.s.pids)) { if (this.dead) return; if (!p.on && p.away && p.away <= n) this.remove(k); } }
  tick() { if (this.dead) return; this.sweep(); if (this.dead) return; if (!this.count() && (this.s.ever || this.io.now() - this.s.created >= EMPTY_TTL)) { this.dead = true; return this.io.kill(); } this.plan(); }
  plan() { let at = 0; for (const p of Object.values(this.s.pids)) if (!p.on && p.away) at = at ? Math.min(at, p.away) : p.away; if (!this.s.ever) at = at ? Math.min(at, this.s.created + EMPTY_TTL) : this.s.created + EMPTY_TTL; this.io.schedule(at); }
}

// STUN for everybody; TURN only for people in a room, with short-lived credentials. The keys never leave the server.
export async function iceServers(env) {
  const out = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  try {
    if (env.TURN_ID && env.TURN_TOKEN) {           // Cloudflare Realtime TURN
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + env.TURN_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 6 * 3600 }) });
      if (r.ok) { const j = await r.json(); for (const s of [].concat(j.iceServers || [])) if (s && s.username) out.push({ ...s, urls: [].concat(s.urls).filter(x => !/:53(\?|$)/.test(x)) }); }
    } else if (env.TURN_URLS && env.TURN_SECRET) { // your own coturn with use-auth-secret
      const user = (Math.floor(Date.now() / 1000) + 6 * 3600) + ':vx', key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.TURN_SECRET), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
      const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(user)));
      out.push({ urls: String(env.TURN_URLS).split(',').map(s => s.trim()).filter(Boolean), username: user, credential: btoa(String.fromCharCode(...sig)) });
    }
  } catch (e) {}
  return out;
}
