/* ================= #Своя рамка (от Premium) и вид «Как в Minecraft» ================= */
/* Рамка хранится в профиле картинкой frimg, во frame стоит px2own. Картинка сразу готовится так, чтобы окно для аватара было ровно посередине
   и занимало 1/FROWN её стороны, поэтому рисует её общий код рамок (.f-px2own в 10-details.css) */
const FROWN = 2.2;
/* годится ли картинка рамки: она попадает прямо в стиль, поэтому только png или webp и только буквы base64 */
const frOwnOk = s => typeof s === 'string' && s.length < 100000 && /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);

/* #окно в картинке: лучи из середины до непрозрачного места → {x, y, r} в точках картинки или null, если середина закрашена */
function frHole(c) {
  const S = c.width,
    d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data,
    solid = (x, y) => d[((y | 0) * S + (x | 0)) * 4 + 3] > 110;
  let x = S / 2,
    y = S / 2,
    r = 0;
  if (solid(x, y)) return null;
  for (let turn = 0; turn < 4; turn++) {
    const hit = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      for (let q = 1; q < S; q++) {
        const px = x + Math.cos(a) * q,
          py = y + Math.sin(a) * q;
        if (px < 0 || py < 0 || px >= S || py >= S) break;
        if (solid(px, py)) {
          hit.push([px, py, q]);
          break;
        }
      }
    }
    /* рамка видна меньше чем с половины сторон: окна нет */
    if (hit.length < 36) return null;
    x = hit.reduce((s, h) => s + h[0], 0) / hit.length;
    y = hit.reduce((s, h) => s + h[1], 0) / hit.length;
    const l = hit.map(h => Math.hypot(h[0] - x, h[1] - y)).sort((a, b) => a - b);
    r = l[(l.length * 0.4) | 0];
  }
  return r > S * 0.12 ? { x, y, r } : null;
}
/* #готовая рамка: size — размер в процентах. Если окна нет, из картинки вырезается кольцо */
function frBake(im, size) {
  const S = 512,
    c = document.createElement('canvas'),
    g = c.getContext('2d', { willReadFrequently: true }),
    w = im.naturalWidth || S,
    h = im.naturalHeight || S;
  c.width = c.height = S;
  let k = Math.min(S / w, S / h);
  g.drawImage(im, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
  let o = frHole(c);
  if (!o) {
    k = Math.max(S / w, S / h);
    g.clearRect(0, 0, S, S);
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
    g.moveTo(S * 0.86, S / 2);
    g.arc(S / 2, S / 2, S * 0.36, 0, Math.PI * 2);
    g.clip('evenodd');
    g.drawImage(im, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
    o = { x: S / 2, y: S / 2, r: S * 0.36 };
  }
  /* меньше сторона — меньше вес: рамка лежит в профиле, а его скачивают другие люди */
  let out = '';
  for (const n of [320, 256, 200, 150]) {
    const t = document.createElement('canvas'),
      q = t.getContext('2d'),
      z = ((n / FROWN / 2 / o.r) * size) / 100;
    t.width = t.height = n;
    q.imageSmoothingQuality = 'high';
    q.drawImage(c, n / 2 - o.x * z, n / 2 - o.y * z, S * z, S * z);
    out = t.toDataURL('image/webp', 0.86);
    if (!/^data:image\/webp/.test(out)) out = t.toDataURL('image/png');
    if (out.length < 60000) break;
  }
  return out;
}

/* #окно выбора: аватар в новой рамке и её размер */
vxDlg(
  'fro',
  'Your own frame',
  `<div id="frov"></div>${vxRg('fros', 'Size', 60, 150, 1, 97)}<div class="set-actions"><button class="tg" id="froch"></button><button class="tg on" id="frook"></button></div><input type="file" id="frof" accept="image/*" hidden>`
);
{
  let im = null,
    out = '';
  const show = () => {
    out = frBake(im, +$('fros').value);
    $('frosv').textContent = $('fros').value + '%';
    $('frov').innerHTML = avFr({ ...profPub(), frame: 'px2own', frimg: out }, 110);
  };
  /* нажали на свою рамку в редакторе */
  window.frOwnPick = () => $('frof').click();
  $('froch').onclick = () => $('frof').click();
  $('fros').oninput = () => im && show();
  $('frof').onchange = e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const n = new Image(),
      u = URL.createObjectURL(f);
    n.onload = () => {
      URL.revokeObjectURL(u);
      im = n;
      $('fros').value = 97;
      $('froch').textContent = tr('Choose another picture');
      $('frook').textContent = tr('Save');
      show();
      if ($('fro').hidden) showAnim($('fro'));
    };
    n.onerror = () => {
      URL.revokeObjectURL(u);
      toast(tr('Couldn’t open this picture'));
    };
    n.src = u;
  };
  $('frook').onclick = () => {
    if (!im || !unlocked('frm', 'px2own')) return;
    if (!frOwnOk(out)) {
      toast(tr('Couldn’t open this picture'));
      return;
    }
    /* прежний вид — в отмену редактора */
    PS.undo.push(JSON.stringify(psSnap()));
    prof.frimg = out;
    prof.frame = 'px2own';
    profSave();
    profDraw();
    mebUpd();
    if ($('psund')) $('psund').disabled = false;
    togProfPush();
    vxHide('fro');
  };
  $('fro').addEventListener('vxclose', () => (im = null));
}

/* #вид «Как в Minecraft»: всё сразу одним нажатием, остальное в профиле не меняется */
const CRAFTLOOK = { col: '#5da83a', cover: 'pxblocks', frame: 'px2blocks', nst: 'craft', nfont: 'craft', avs: '' };
$('pedit').addEventListener('click', e => {
  if (!e.target.closest('#pslcraft')) return;
  psPut({ ...psSnap(PS_LOOK), ...CRAFTLOOK }, PS_LOOK);
  toast(tr('Look applied'));
});