// Private rooms on Cloudflare: one Durable Object per room. It handles one event at a time, so "3 people max" holds even when two join at once.
import { RoomCore, newState, newRoomId, ROOM_RE, iceServers } from './rooms-core.js';

export class RoomDO {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.core = null;
    ctx.blockConcurrencyWhile(async () => { const s = await ctx.storage.get('s'); if (s) this.make(s); });
  }
  make(s) {
    this.core = new RoomCore(s, {
      send: (c, o) => { try { c.send(JSON.stringify(o)); } catch (e) {} },
      close: (c, code) => { try { c.close(code, ''); } catch (e) {} },
      now: () => Date.now(),
      save: () => { if (this.core) this.ctx.storage.put('s', this.core.s); },
      schedule: at => { if (at) this.ctx.storage.setAlarm(at); else this.ctx.storage.deleteAlarm(); },
      kill: () => this.kill(),
    });
  }
  async kill() {                                   // the room and its temporary chat are gone for good
    const c = this.core; this.core = null; if (c) for (const ws of c.conns.keys()) { try { ws.send(JSON.stringify({ t: 'gone' })); ws.close(4004, ''); } catch (e) {} }
    await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }
  async alarm() { if (this.core) this.core.tick(); }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/init') { if (this.core) return new Response('exists', { status: 409 }); this.make(newState(Date.now())); await this.ctx.storage.put('s', this.core.s); this.core.plan(); return new Response('ok'); }
    if (u.pathname === '/ice') { if (!this.core || !this.core.check(u.searchParams.get('pid'), u.searchParams.get('sk'))) return new Response('no', { status: 403 }); return Response.json({ iceServers: await iceServers(this.env) }); }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    const [client, server] = Object.values(new WebSocketPair()); server.accept();
    if (!this.core) { server.send(JSON.stringify({ t: 'gone' })); server.close(4004, ''); return new Response(null, { status: 101, webSocket: client }); }
    server.addEventListener('message', e => { if (this.core) this.core.msg(server, typeof e.data === 'string' ? e.data : ''); });
    const end = () => { if (this.core) this.core.closed(server); };
    server.addEventListener('close', end); server.addEventListener('error', end);
    return new Response(null, { status: 101, webSocket: client });
  }
}

// /rooms (POST: create), /rooms/<id>/ws (WebSocket), /rooms/<id>/ice?pid=&sk= (STUN/TURN for members only)
export async function roomsRoute(req, env, url, json, often) {
  if (!env.ROOMS) return json({ e: 'off' }, 404);
  const ip = req.headers.get('cf-connecting-ip') || '';
  if (url.pathname === '/rooms' && req.method === 'POST') {
    if (often('rc' + ip, 3600000, 30)) return json({ e: 'often' }, 429);
    for (let i = 0; i < 3; i++) { const id = newRoomId(), r = await env.ROOMS.get(env.ROOMS.idFromName(id)).fetch('https://room/init'); if (r.ok) return json({ id }); }
    return json({ e: 'err' }, 500);
  }
  const m = url.pathname.match(/^\/rooms\/([A-Za-z0-9_-]{22})\/(ws|ice)$/); if (!m || !ROOM_RE.test(m[1])) return null;
  const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
  if (m[2] === 'ice') { if (often('ri' + ip, 60000, 30)) return json({ e: 'often' }, 429); const r = await stub.fetch('https://room/ice' + url.search); return r.ok ? json(await r.json()) : json({ e: 'no' }, 403); }
  if (often('rw' + ip, 60000, 40)) return new Response('often', { status: 429 });
  return stub.fetch(req);
}
