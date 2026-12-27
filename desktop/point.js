// Пальцы друзей поверх показанного экрана. Окно прозрачное и пропускает все нажатия.
const F = new Map(), SVG = '<svg viewBox="0 0 24 24"><path fill="#000a" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M9 12V4.5a1.75 1.75 0 0 1 3.5 0V11l5 1.1a2.5 2.5 0 0 1 2 2.8l-.6 3.6A3 3 0 0 1 16 21h-3.6a4 4 0 0 1-3.1-1.5L5 14.5a1.5 1.5 0 0 1 2.3-2L9 14Z"/></svg>';
window.vxPoint.on(m => {
  const x = m.x * innerWidth, y = m.y * innerHeight;
  let e = F.get(m.by);
  if (!e) { e = document.createElement('div'); e.className = 'f'; e.innerHTML = SVG; e.appendChild(document.createElement('b')); document.body.appendChild(e); F.set(m.by, e); }
  e.style.setProperty('--h', m.hue); e.lastChild.textContent = m.name; e.style.transform = `translate(${x}px,${y}px)`; e.style.opacity = 1;
  clearTimeout(e.t); e.t = setTimeout(() => { e.style.opacity = 0; e.t = setTimeout(() => { e.remove(); F.delete(m.by); }, 400); }, 2200);
  if (m.c) { const r = document.createElement('i'); r.className = 'r'; r.style.setProperty('--h', m.hue); r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 720); }
});
