/* ─── Тонкая настройка, своя картинка для проверенных ─── */
/* ================= #Больше содержимого, тонкая настройка, своя картинка для проверенных профилей ================= */
/* #своя картинка на фон: основатель и профили с галочкой */
function picSync() {
  const u = myUid();
  if (!u) return;
  try {
    const m = MOD[u];
    if (m && m.verified) localStorage.setItem('voxelify-pic', u);
    else if (MODT[u] && localStorage.getItem('voxelify-pic') === u) localStorage.removeItem('voxelify-pic');
  } catch (e) {}
}
/* ниже дополнена 3 раза, все места: node tools/where.js canPic */
function canPic() {
  if (isFounder()) return true;
  const u = myUid();
  if (!u) return false;
  if (myMod().verified) return true;
  try {
    return !MODT[u] && localStorage.getItem('voxelify-pic') === u;
  } catch (e) {
    return false;
  }
}
const picNo = () => toast(tr('Your own picture is for profiles with a check mark'));
$('bgpick').onclick = () => {
  canPic() ? $('bgfile').click() : picNo();
};
const bgFile40 = $('bgfile').onchange;
$('bgfile').onchange = e => {
  if (!canPic()) {
    e.target.value = '';
    picNo();
    return;
  }
  return bgFile40(e);
};
$('cbb').addEventListener(
  'click',
  e => {
    if (e.target.closest('#cbpick') && !canPic()) {
      e.stopImmediatePropagation();
      picNo();
    }
  },
  true
);
$('cbb').addEventListener(
  'change',
  e => {
    if (e.target.id === 'cbf' && !canPic()) {
      e.stopImmediatePropagation();
      e.target.value = '';
      picNo();
    }
  },
  true
);
const cbPublish40 = cbPublish;
cbPublish = async function () {
  if (cbEd && cbEd.k === 'image' && !canPic()) {
    picNo();
    return;
  }
  return cbPublish40();
};
const meLoad40 = meLoad;
meLoad = async function () {
  await meLoad40();
  picSync();
};

/* #наклейки, обложки, рамки */
Object.assign(STKR, {
  rocket: S48(
    '<path d="M24 3c8 7 10 16 8 27H16C14 19 16 10 24 3z" fill="#e8ecf7"/><circle cx="24" cy="17" r="4.500" fill="#3fa9ff"/><path d="M16 24l-7 9 7-1zM32 24l7 9-7-1z" fill="#ff4f6d"/><path d="M19 31h10l-5 14z" fill="#ffb02f"/>'.replace(
      '4.500',
      '4.5'
    )
  ),
  planet: S48(
    '<circle cx="24" cy="24" r="13" fill="#b07cff"/><path d="M13 19c7 3 15 3 22 0M12 27c8 3 16 3 24 0" stroke="#8a4fe8" stroke-width="3" fill="none"/><ellipse cx="24" cy="24" rx="22" ry="6" fill="none" stroke="#ffd84f" stroke-width="3" transform="rotate(-18 24 24)"/>'
  ),
  vinyl: S48(
    '<circle cx="24" cy="24" r="20" fill="#15121f"/><circle cx="24" cy="24" r="15" fill="none" stroke="#3a3550" stroke-width="1.5"/><circle cx="24" cy="24" r="11" fill="none" stroke="#3a3550" stroke-width="1.5"/><circle cx="24" cy="24" r="7" fill="#ff4fa0"/><circle cx="24" cy="24" r="2" fill="#15121f"/>'
  ),
  ghost: S48(
    '<path d="M9 42V22a15 15 0 0 1 30 0v20l-5-4-5 4-5-4-5 4-5-4z" fill="#f4f0ff"/><circle cx="18" cy="22" r="3" fill="#2b2540"/><circle cx="30" cy="22" r="3" fill="#2b2540"/><ellipse cx="24" cy="30" rx="3" ry="2" fill="#ff8fb0"/>'
  ),
  cherry: S48(
    '<path d="M16 32C18 20 24 12 36 7M33 33C34 22 35 14 36 7" fill="none" stroke="#4f9f3f" stroke-width="2.6"/><path d="M36 7c-6-3-12-2-15 2 5 3 11 2 15-2z" fill="#6fcf5f"/><circle cx="14" cy="35" r="8" fill="#e8213f"/><circle cx="33" cy="36" r="8" fill="#ff3b55"/>'
  ),
  smile: S48(
    '<circle cx="24" cy="24" r="20" fill="#ffd84f"/><circle cx="17" cy="19" r="3" fill="#4a3200"/><circle cx="31" cy="19" r="3" fill="#4a3200"/><path d="M13 28c4 9 18 9 22 0z" fill="#4a3200"/>'
  ),
  cloud: S48(
    '<path d="M13 37a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1 1 20z" fill="#dff1ff"/><path d="M13 37h23a10 10 0 0 0 9-7c-9 4-28 5-41-2a9 9 0 0 0 9 9z" fill="#b5dcff"/>'
  ),
  clover: S48(
    '<path d="M25 25c2 8 1 14-4 20" fill="none" stroke="#2f8f3f" stroke-width="3"/><g fill="#45c65f"><circle cx="18" cy="14" r="7"/><circle cx="30" cy="14" r="7"/><circle cx="14" cy="25" r="7"/><circle cx="34" cy="25" r="7"/><circle cx="24" cy="20" r="7"/></g>'
  ),
  phones: S48(
    '<path d="M7 30v-5a17 17 0 0 1 34 0v5" fill="none" stroke="#7a5cff" stroke-width="4"/><rect x="4" y="27" width="10" height="15" rx="4" fill="#ff4fd8"/><rect x="34" y="27" width="10" height="15" rx="4" fill="#ff4fd8"/>'
  ),
  cassette: S48(
    '<rect x="3" y="10" width="42" height="29" rx="4" fill="#ff8a3d"/><rect x="8" y="15" width="32" height="13" rx="3" fill="#fff3df"/><circle cx="17" cy="21.5" r="4" fill="#2a1a12"/><circle cx="31" cy="21.5" r="4" fill="#2a1a12"/><path d="M13 39l3-7h16l3 7z" fill="#b3541a"/>'
  ),
  trophy: S48(
    '<path d="M13 6h22v10a11 11 0 0 1-22 0z" fill="#ffc83d"/><path d="M13 9H5c0 9 4 12 9 12M35 9h8c0 9-4 12-9 12" fill="none" stroke="#e89b00" stroke-width="3"/><path d="M21 26h6v8h-6z" fill="#e89b00"/><rect x="14" y="34" width="20" height="8" rx="2" fill="#7a4a12"/>'
  ),
  shelf: S48(
    '<rect x="6" y="8" width="8" height="32" rx="1.5" fill="#ff4f6d"/><rect x="15" y="12" width="7" height="28" rx="1.5" fill="#3fa9ff"/><rect x="23" y="6" width="9" height="34" rx="1.5" fill="#ffd84f"/><path d="M35 13l7-2 5 28-7 2z" fill="#45c65f" transform="translate(-3 0)"/>'
  ),
  artpal: S48(
    '<path d="M24 5C12 5 4 13 4 24s9 19 18 19c5 0 3-5 2-7-1-4 2-6 6-6h6c6 0 9-3 9-9C45 11 35 5 24 5z" fill="#f3d9b1"/><circle cx="14" cy="23" r="3.500" fill="#ff4f6d"/><circle cx="20" cy="13" r="3.500" fill="#3fa9ff"/><circle cx="31" cy="13" r="3.500" fill="#45c65f"/><circle cx="38" cy="21" r="3.500" fill="#b07cff"/>'.replace(
      /3\.500/g,
      '3.5'
    )
  ),
  glass: S48(
    '<path d="M12 5h24v4c0 8-8 11-8 15s8 7 8 15v4H12v-4c0-8 8-11 8-15s-8-7-8-15z" fill="#bfe9ff" opacity=".8"/><path d="M17 13h14c-2 5-6 7-7 10-1-3-5-5-7-10zM15 41c1-6 6-7 9-11 3 4 8 5 9 11z" fill="#ffb02f"/><path d="M10 5h28M10 43h28" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/>'
  ),
  fmbox: S48(
    '<path d="M14 15L36 5" stroke="#c0c6d4" stroke-width="2.5" stroke-linecap="round"/><rect x="4" y="15" width="40" height="26" rx="5" fill="#2fb5a8"/><circle cx="15" cy="28" r="7" fill="#0e4a45"/><circle cx="15" cy="28" r="3" fill="#8ff7e8"/><rect x="26" y="21" width="14" height="6" rx="2" fill="#d8fff9"/><circle cx="29" cy="34" r="2.500" fill="#ffd84f"/><circle cx="37" cy="34" r="2.500" fill="#ff4f6d"/>'.replace(
      /2\.500/g,
      '2.5'
    )
  ),
  mic: S48(
    '<rect x="16" y="4" width="16" height="25" rx="8" fill="#e05cff"/><path d="M16 13h16M16 19h16" stroke="#8a1fb0" stroke-width="2"/><path d="M10 23a14 14 0 0 0 28 0M24 37v7M16 44h16" fill="none" stroke="#dfe3f0" stroke-width="3.500" stroke-linecap="round"/>'.replace(
      '3.500',
      '3.5'
    )
  ),
  snip: S48(
    '<path d="M15 31L37 5M33 31L11 5" stroke="#dfe3f0" stroke-width="4" stroke-linecap="round"/><circle cx="12" cy="36" r="6.5" fill="none" stroke="#ff4f6d" stroke-width="4"/><circle cx="36" cy="36" r="6.5" fill="none" stroke="#ff4f6d" stroke-width="4"/>'
  )
});
STKFREE.push('rocket', 'planet', 'vinyl', 'ghost', 'cherry', 'smile', 'cloud', 'clover');
Object.assign(STKBADGE, {
  phones: 'melo',
  cassette: 'h10',
  trophy: 'h100',
  shelf: 'coll',
  artpal: 'style',
  glass: 'focus',
  fmbox: 'radio',
  mic: 'lyric',
  snip: 'maker'
});
Object.assign(FRAMES, {
  dots: ['Dots', ''],
  ruby: ['Ruby', ''],
  emerald: ['Emerald', ''],
  candy: ['Candy', ''],
  laser: ['Laser', 'b'],
  toxic: ['Toxic', 'b'],
  plasma: ['Plasma', 'b'],
  holo: ['Hologram', 'b']
});
const BREW = {
  frm: { laser: 'focus', toxic: 'owl', plasma: 'h100', holo: 'friend' }
};
const unlocked40 = unlocked;
unlocked = function (kind, k) {
  const b = BREW[kind] && BREW[kind][k];
  return b ? isFounder() || !!bdg.e[b] : unlocked40(kind, k);
};
/* #имена, шрифты, форма аватара */
Object.assign(NST, { plasma: 'Plasma', toxic: 'Toxic', candy: 'Candy', holo: 'Hologram', laser: 'Laser', outline: 'Outline', craft: 'Blocky', splash: 'Splash text', ench: 'Enchanted' });
Object.assign(NFONT, { elegant: 'Elegant', type: 'Typewriter', wide: 'Wide' });
const AVS = { '': 'Round', soft: 'Rounded', square: 'Square' };

/* #значки */
BADGES.push(
  ['h500', 'award', '500 hours', '500 hours of music'],
  ['p1000', 'bars', 'Music maniac', '1000 plays'],
  ['t500', 'disc', 'Archivist', '500 tracks in the library'],
  ['alb20', 'list', 'Curator', '20 albums']
);

/* #свои фоны: ещё 8 видов и готовые наборы */
Object.assign(CBK, {
  rain: 'Rain',
  snow: 'Snow',
  flies: 'Fireflies',
  curt: 'Aurora',
  code: 'Matrix',
  galaxy: 'Space',
  city: 'Neon city',
  plasma: 'Plasma'
});
const CB21 = new Set(['rain', 'snow', 'flies', 'curt', 'code', 'galaxy', 'city', 'plasma']);
const cbDraw40 = cbDraw;
cbDraw = function (x, W, H, t, s, st) {
  if (!CB21.has(s.k)) return cbDraw40(x, W, H, t, s, st);
  const [c1, c2, c3] = s.c,
    sp = s.sp / 5,
    dn = s.dn,
    m = Math.min(W, H),
    C = [c1, c2, c3],
    R = k => {
      const v = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    A = (h, a) => {
      const [r, g, b] = cbRgb(h);
      return `rgba(${r},${g},${b},${a})`;
    },
    wrap = (v, n) => ((v % n) + n) % n;
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#04010a');
  g.addColorStop(1, A(c1, 1));
  x.fillStyle = '#04010a';
  x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.4;
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.globalAlpha = 1;
  if (s.k === 'rain') {
    x.lineWidth = Math.max(1, m / 500);
    for (let i = 0; i < dn * 26; i++) {
      const z = 0.4 + R(i) * 0.6,
        px = wrap(R(i + 1) * W + t * 10 * sp, W),
        py = wrap(R(i + 2) * H + t * H * 0.9 * sp * z, H * 1.1),
        l = H * 0.06 * z;
      x.strokeStyle = A(C[i % 3], 0.25 + 0.45 * z);
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px - l * 0.12, py - l);
      x.stroke();
    }
  } else if (s.k === 'snow') {
    for (let i = 0; i < dn * 22; i++) {
      const z = 0.3 + R(i) * 0.7,
        px = wrap(R(i + 1) * W + Math.sin(t * sp * 0.6 + i) * m * 0.04, W),
        py = wrap(R(i + 2) * H + t * H * 0.07 * sp * z, H * 1.05);
      x.fillStyle = i % 4 ? 'rgba(255,255,255,' + (0.3 + 0.6 * z) + ')' : A(C[i % 3], 0.8);
      x.beginPath();
      x.arc(px, py, Math.max(0.8, (m / 220) * z), 0, 7);
      x.fill();
    }
  } else if (s.k === 'flies') {
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < dn * 6; i++) {
      const px = W * (0.5 + 0.48 * Math.sin(t * 0.11 * sp * (1 + R(i)) + i * 7.3)),
        py = H * (0.55 + 0.42 * Math.cos(t * 0.13 * sp * (1 + R(i + 5)) + i * 3.1)),
        a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + R(i + 2)) + i)),
        r = m * (0.012 + R(i + 3) * 0.022),
        q = x.createRadialGradient(px, py, 0, px, py, r * 2.4);
      q.addColorStop(0, A(C[i % 3], a));
      q.addColorStop(1, A(C[i % 3], 0));
      x.fillStyle = q;
      x.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
    }
    x.globalCompositeOperation = 'source-over';
  } else if (s.k === 'curt') {
    x.globalCompositeOperation = 'lighter';
    const n = 2 + Math.round(dn / 3),
      sx = Math.max(3, W / 70);
    for (let l = 0; l < n; l++)
      for (let i = 0; i < W + sx; i += sx) {
        const y =
            H * (0.3 + 0.1 * l) +
            Math.sin((i / W) * 5 + t * 0.25 * sp + l * 2) * H * 0.1 +
            Math.sin((i / W) * 13 - t * 0.4 * sp) * H * 0.03,
          h = H * (0.28 + 0.1 * Math.sin((i / W) * 9 + t * 0.5 * sp + l)),
          q = x.createLinearGradient(0, y - h, 0, y + h * 0.3);
        q.addColorStop(0, A(C[l % 3], 0));
        q.addColorStop(0.75, A(C[l % 3], 0.3));
        q.addColorStop(1, A(C[l % 3], 0));
        x.fillStyle = q;
        x.fillRect(i, y - h, sx + 1, h * 1.3);
      }
    x.globalCompositeOperation = 'source-over';
  } else if (s.k === 'code') {
    const fs = Math.max(8, Math.round(m / 26)),
      n = Math.floor(W / fs);
    x.font = fs + 'px monospace';
    for (let i = 0; i < n; i++) {
      if (R(i + 9) > 0.25 + dn * 0.075) continue;
      const hd = Math.floor(wrap(R(i) * 60 + t * 9 * sp * (0.5 + R(i + 1)), H / fs + 18));
      for (let j = 0; j < 14; j++) {
        const yy = hd - j;
        if (yy < 0 || yy * fs > H) continue;
        x.fillStyle = j ? A(C[i % 3], 1 - j / 14) : '#fff';
        x.fillText(String.fromCharCode(0x30a1 + Math.floor(R(i * 31 + yy * 7 + Math.floor(t * 3 + j)) * 80)), i * fs, yy * fs);
      }
    }
  } else if (s.k === 'galaxy') {
    x.globalCompositeOperation = 'lighter';
    g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, m * 0.35);
    g.addColorStop(0, A(c3, 0.8));
    g.addColorStop(1, A(c2, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < dn * 70; i++) {
      const u = R(i),
        r = u * Math.max(W, H) * 0.6,
        a = u * 7 + (i % 3) * 2.094 + R(i + 1) * 0.9 + t * 0.12 * sp * (1.3 - u),
        px = W / 2 + Math.cos(a) * r,
        py = H / 2 + Math.sin(a) * r * 0.6,
        z = Math.max(1, (m / 380) * (1.4 - u));
      x.fillStyle = A(C[i % 3], 0.35 + 0.6 * R(i + 2));
      x.fillRect(px, py, z, z);
    }
    x.globalCompositeOperation = 'source-over';
  } else if (s.k === 'city') {
    g = x.createRadialGradient(W * 0.7, H * 0.35, 0, W * 0.7, H * 0.35, m * 0.35);
    g.addColorStop(0, A(c3, 0.9));
    g.addColorStop(0.45, A(c3, 0.35));
    g.addColorStop(1, A(c3, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let l = 0; l < 3; l++) {
      const bw = W / (8 + l * 3),
        off = (t * 4 * sp * (l + 1) * W) / 900;
      for (let i = -1; i < 12 + l * 4; i++) {
        const id = i + Math.floor(off / bw),
          px = i * bw - (off % bw),
          h = H * (0.2 + 0.1 * (2 - l) + 0.26 * R(id * 3 + l * 50)),
          y = H - h;
        x.fillStyle = ['#150a2b', '#0e0720', '#070312'][l];
        x.fillRect(px, y, bw * 0.9, h);
        const cs = Math.max(3, bw / 5);
        for (let a = 0; a < 3; a++)
          for (let b = 0; b * cs * 1.9 < h; b++)
            if (R(id * 17 + a * 5 + b * 11 + l) < dn * 0.045) {
              x.fillStyle = A(C[(a + b + Math.abs(id)) % 3], 0.45 + 0.4 * Math.abs(Math.sin(t * 0.5 + id + b)));
              x.fillRect(px + bw * 0.12 + a * cs * 1.5, y + cs + b * cs * 1.9, cs * 0.8, cs);
            }
      }
    }
  } else if (s.k === 'plasma') {
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4 + dn; i++) {
      const px = W * (0.5 + 0.5 * Math.sin(t * 0.23 * sp + i * 1.9 + Math.cos(t * 0.1 * sp + i))),
        py = H * (0.5 + 0.5 * Math.cos(t * 0.19 * sp + i * 2.7 + Math.sin(t * 0.13 * sp + i))),
        r = m * (0.3 + 0.2 * Math.sin(t * 0.4 * sp + i)),
        q = x.createRadialGradient(px, py, 0, px, py, r);
      q.addColorStop(0, A(C[i % 3], 0.55));
      q.addColorStop(1, A(C[i % 3], 0));
      x.fillStyle = q;
      x.fillRect(0, 0, W, H);
    }
    x.globalCompositeOperation = 'source-over';
  }
};
try {
  const o = JSON.parse(localStorage.getItem('voxelify-cbg') || 'null');
  if (o) CB = cbClean(o);
  if (cfg.bgtpl === 'custom') bgRender();
} catch (e) {}
const CBSET = [
  ['Midnight', 'galaxy', '#1d2f6f', '#7aa2ff', '#ffffff', 3, 6],
  ['Tokyo night', 'city', '#3a1060', '#ff3e9a', '#4fe3ff', 4, 7],
  ['Plasma', 'plasma', '#ff00ff', '#00e5ff', '#7a2bff', 5, 5],
  ['Matrix', 'code', '#003b14', '#00ff6a', '#b8ffd9', 5, 7],
  ['Northern lights', 'curt', '#03101a', '#4dffc3', '#7a5cff', 4, 6],
  ['Fireflies', 'flies', '#0c2a12', '#ffe14f', '#8dff6a', 4, 7],
  ['Winter night', 'snow', '#1c2b4a', '#9be7ff', '#ffffff', 5, 7],
  ['Thunderstorm', 'rain', '#0b1424', '#93c5fd', '#e0e7ff', 7, 7],
  ['Coral reef', 'bubbles', '#02303f', '#2dd4bf', '#ff7f6e', 4, 6],
  ['Outrun', 'grid', '#ff2975', '#8c1eff', '#ffd36e', 6, 6],
  ['Disco', 'rings', '#ff4fd8', '#ffd84f', '#4fd8ff', 7, 6],
  ['Sunset', 'waves', '#ff5f6d', '#ffc371', '#8b3a9d', 4, 5],
  ['Candy', 'grad', '#ff7ab8', '#ffd1e6', '#b58cff', 4, 5],
  ['Lava lamp', 'orbs', '#ff5a36', '#ff8a3d', '#7a2bff', 3, 6]
];
const cbEdDraw40 = cbEdDraw;
cbEdDraw = function () {
  cbEdDraw40();
  $('cbpv').insertAdjacentHTML(
    'afterend',
    `<div class="fld"><span>${esc(tr('Ready-made'))}</span><div class="rb wrap cbset">${CBSET.map((s, i) => `<button class="tg" data-cbset="${i}" style="--a:${s[2]};--b:${s[3]}"><i></i>${esc(tr(s[0]))}</button>`).join('')}</div></div>`
  );
};
$('cbb').addEventListener('click', e => {
  const b = e.target.closest('[data-cbset]');
  if (!b) return;
  const s = CBSET[+b.dataset.cbset];
  Object.assign(cbEd, { k: s[1], c: [s[2], s[3], s[4]], sp: s[5], dn: s[6] });
  cancelAnimationFrame(cbPrevRaf);
  cbEdDraw();
});

/* #темы */
{
  const add = (k, n, cat, acc, bgc, skin, bgtpl, viz, o) => {
    STYLES[k] = [
      n,
      {
        acc,
        bgc,
        glow: cat === 'light' || cat === 'pastel' ? 35 : 65,
        theme: cat === 'light' || cat === 'pastel' ? 'light' : 'dark',
        skin,
        bgtpl,
        bgvar: '0',
        rainbow: false,
        font: 'sys',
        bshape: 'round',
        bplay: 'glow',
        cstyle: 'grad',
        cur: 'trail',
        viz,
        ...o
      }
    ];
    STCAT[k] = cat;
  };
  add('abyss', 'Abyss', 'dark', '#22d3ee', '#01080f', 'glass', 'water', 'ribbon', { bgvar: '1' });
  add('raven', 'Raven', 'dark', '#94a3b8', '#08090c', 'flat', '', 'off', { glow: 15, bshape: 'soft' });
  add('plum', 'Plum', 'dark', '#d946ef', '#160618', 'voxel', '', 'mirror');
  add('starlit', 'Starlight', 'dark', '#c7d2fe', '#05061a', 'glass', 'space', 'dots', { bgvar: '2' });
  add('electro', 'Electro', 'neon', '#00ffd5', '#00100e', 'glass', 'synth', 'peaks', { glow: 100 });
  add('cherryn', 'Cherry neon', 'neon', '#ff0f5b', '#12000a', 'voxel', 'lava', 'mirror', { glow: 95 });
  add('lime', 'Lime', 'neon', '#c6ff00', '#080d00', 'pixel', 'matrix', 'peaks', { bshape: 'square', font: 'mono' });
  add('dew', 'Morning dew', 'light', '#0d9488', '#effcf9', 'glass', 'water', 'off');
  add('linen', 'Linen', 'light', '#9a6b3f', '#faf6f0', 'flat', '', 'off', { font: 'serif', bshape: 'soft' });
  add('mountain', 'Mountains', 'nature', '#7dd3fc', '#0a1420', 'glass', 'snow', 'ribbon');
  add('canyon', 'Canyon', 'nature', '#fb923c', '#1b0d06', 'flat', 'fire', 'off', { bgvar: '1', font: 'serif' });
  add('meteor', 'Meteor shower', 'nature', '#fca5a5', '#08040d', 'glass', 'space', 'dots', { bgvar: '1' });
  add('cassettet', 'Cassette', 'retro', '#f59e0b', '#1a1208', 'voxel', '', 'mirror', { font: 'mono' });
  add('arcade2', 'Arcade cabinet', 'retro', '#22d3ee', '#14002b', 'pixel', 'synth', 'peaks', { font: 'mono', bshape: 'square' });
  add('marsh', 'Marshmallow', 'pastel', '#d16ba5', '#fff5fb', 'glass', '', 'off', { font: 'round' });
  add('sorbet', 'Sorbet', 'pastel', '#f97066', '#fff4f1', 'glass', 'sakura', 'off', { font: 'round' });
}
try {
  if (!$('stbox').hidden) presetsUI();
} catch (e) {}

/* #визуализатор: высота и чувствительность */
function vizUI() {
  const h = Math.max(24, Math.min(120, +cfg.vzh || 44)),
    s = Math.max(50, Math.min(200, +cfg.vzs || 100));
  vz.style.height = h + 'px';
  $('vzh').value = h;
  $('vzs').value = s;
}
$('vzh').oninput = e => {
  cfg.vzh = +e.target.value;
  vizUI();
  persist();
};
$('vzs').oninput = e => {
  cfg.vzs = +e.target.value;
  vizUI();
  persist();
};
const syncSet40 = syncSet;
syncSet = function () {
  syncSet40();
  vizUI();
};
vizUI();

/* #длинные списки: строки за экраном не рисуются */
const draw40 = draw;
draw = function () {
  draw40();
  const l = $('list');
  l.classList.toggle('bigl', l.childElementCount > 150);
};
