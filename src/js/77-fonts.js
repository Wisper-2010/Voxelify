/* ================= #Шрифты: файлы лежат в site/fonts, все свободные (лицензии там же) ================= */
/* ключ: [название, имя файла, начертания, размер букв в процентах, 1 — годится и для всего приложения].
   Начертания: v — один файл на все толщины, 2 — обычный и жирный, 1 — только обычный.
   Новый шрифт: положить в site/fonts файлы имя-latin-….woff2 и имя-cyrillic-….woff2 и добавить сюда строку */
const VXF = {
  craft: ['Minecraft style', 'monocraft', 2, 92, 1],
  arcade: ['Press Start 2P', 'press-start-2p', 1, 72],
  handjet: ['Handjet', 'handjet', 'v', 124, 1],
  tektur: ['Tektur', 'tektur', 'v', 98, 1],
  exo: ['Exo 2', 'exo-2', 'v', 102, 1],
  russo: ['Russo One', 'russo-one', 1, 96, 1],
  comfortaa: ['Comfortaa', 'comfortaa', 'v', 96, 1],
  nunito: ['Nunito', 'nunito', 'v', 103, 1],
  balsamiq: ['Balsamiq Sans', 'balsamiq-sans', 2, 100, 1],
  oswald: ['Oswald', 'oswald', 'v', 100, 1],
  philos: ['Philosopher', 'philosopher', 2, 106, 1],
  underdog: ['Underdog', 'underdog', 1, 100, 1],
  caveat: ['Caveat', 'caveat', 'v', 122, 1],
  unbounded: ['Unbounded', 'unbounded', 'v', 86],
  dela: ['Dela Gothic One', 'dela-gothic-one', 1, 90],
  stalin: ['Stalinist One', 'stalinist-one', 1, 72],
  ruslan: ['Ruslan Display', 'ruslan-display', 1, 104],
  lobster: ['Lobster', 'lobster', 1, 108],
  pacifico: ['Pacifico', 'pacifico', 1, 96],
  marck: ['Marck Script', 'marck-script', 1, 112],
  amatic: ['Amatic SC', 'amatic-sc', 2, 130],
  glitch: ['Rubik Glitch', 'rubik-glitch', 1, 100],
  wet: ['Rubik Wet Paint', 'rubik-wet-paint', 1, 100],
  bubbles: ['Rubik Bubbles', 'rubik-bubbles', 1, 100]
};
/* #стили: браузер скачивает файл, только когда буквы этого шрифта видны на экране */
{
  const SET = {
      latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212',
      cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'
    },
    /* толщина в имени файла → для каких толщин он работает */
    WGT = { v: { wght: '100 900' }, 2: { 400: '100 599', 700: '600 900' }, 1: { 400: '100 900' } };
  let css = '';
  for (const k in VXF) {
    const [, file, w, size, ui] = VXF[k],
      fam = `'vx-${k}',system-ui,sans-serif`;
    for (const s in SET)
      for (const n in WGT[w])
        css += `@font-face{font-family:'vx-${k}';src:url(fonts/${file}-${s}-${n}.woff2) format('woff2');font-weight:${WGT[w][n]};font-display:swap;size-adjust:${size}%;unicode-range:${SET[s]}}`;
    css += `.nf-${k}{font-family:${fam}}`;
    if (ui) {
      /* [data-skin] есть всегда: с ним выбранный шрифт сильнее шрифта стиля интерфейса */
      const h = `html[data-skin][data-font='${k}'] `;
      css += `${h}body{font-family:${fam}}${h}:is(button,input,textarea,select){font-family:inherit}`;
    }
  }
  const st = document.createElement('style');
  st.id = 'vxfonts';
  st.textContent = css;
  document.head.append(st);
}
/* #выбор: настройки → оформление (шрифт приложения) и редактор профиля (шрифт имени) */
for (const k in VXF) {
  NFONT[k] = VXF[k][0];
  if (!VXF[k][4]) continue;
  FNN[k] = VXF[k][0];
  document
    .querySelector('.seg[data-k="font"]')
    .insertAdjacentHTML('beforeend', `<button data-v="${k}"><span class="nf-${k}">${esc(tr(VXF[k][0]))}</span></button>`);
}
custEdUI();
syncSet();