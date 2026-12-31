/* ─── Книга-гид и набор основателя ─── */
/* ================= #Без спойлеров, книга-гид, набор основателя ================= */
/* #основатель: профиль с почтой VX_OWNER_EMAIL. Здесь только украшения: настоящие права — в правилах Firestore */
const FDS = { stk: ['fdcrown', 'fdgem', 'fdvox', 'fdwings'], cov: ['founder'], frm: ['founder'] };
function isFounder() {
  const a = accCur(),
    em = String(window.VX_OWNER_EMAIL || '')
      .trim()
      .toLowerCase();
  return !!(em && a && a.google && String(a.google.email || '').toLowerCase() === em);
}
Object.assign(STKR, {
  fdcrown: S48(
    '<defs><linearGradient id="fdg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffb300"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient></defs><path d="M6 35L3 13l11 8L24 5l10 16 11-8-3 22z" fill="#1a0833" stroke="url(#fdg1)" stroke-width="2.6" stroke-linejoin="round"/><path d="M7 39h34" stroke="url(#fdg1)" stroke-width="4" stroke-linecap="round"/><path d="M24 17l5 7-5 7-5-7z" fill="#4fe3ff"/><circle cx="3.5" cy="12" r="2.5" fill="#ffd84f"/><circle cx="24" cy="4.5" r="2.5" fill="#ffd84f"/><circle cx="44.5" cy="12" r="2.5" fill="#ffd84f"/>'
  ),
  fdgem: S48(
    '<path d="M13 7h22l10 12-21 24L3 19z" fill="#7a2bff"/><path d="M13 7l-3 12h28L35 7z" fill="#b58cff"/><path d="M10 19l14 24 14-24z" fill="#ff4fd8" opacity=".75"/><path d="M24 7l-7 12 7 24 7-24z" fill="#ffd8fb" opacity=".6"/><path d="M13 7h22l10 12-21 24L3 19z" fill="none" stroke="#ffd84f" stroke-width="2" stroke-linejoin="round"/>'
  ),
  fdvox: S48(
    '<path d="M24 3l18 10v22L24 45 6 35V13z" fill="#1a0833" stroke="#ffc83d" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 24L6 13M24 24l18-11M24 24v21" stroke="#ffc83d" stroke-width="1.6" opacity=".6"/><path d="M27 9L15 26h8l-2 13 12-17h-8z" fill="#ffe14f" stroke="#ff4fd8" stroke-width="1.6" stroke-linejoin="round"/>'
  ),
  fdwings: S48(
    '<g fill="#ffe9a8" stroke="#e8a700" stroke-width="1.4" stroke-linejoin="round"><path d="M22 34C9 36 2 27 2 10c5 4 9 4 11 9 3 1 5 3 6 6 3 1 3 5 3 9z"/><path d="M26 34c13 2 20-7 20-24-5 4-9 4-11 9-3 1-5 3-6 6-3 1-3 5-3 9z"/></g><path d="M24 17l4 8-4 13-4-13z" fill="#b07cff" stroke="#fff" stroke-width="1"/>'
  )
});
COVERS.founder = ['Founder', null];
FRAMES.founder = ['Founder', 'founder'];

/* чужие профили: вещи основателя видны только у аккаунта, который база отметила владельцем, вещи статуса — пока статус действует */
const fdStrip = (p, m) => {
  if (!p || (m && m.role === 'owner')) return p;
  const g = (m && m.gifts) || {},
    ok = (k, v) => Array.isArray(g[k]) && g[k].includes(v);
  return {
    ...p,
    frame: (p.frame === 'founder' && !ok('frm', 'founder')) || !pxTierOk(m, 'frm', p.frame) ? '' : p.frame,
    cover: (p.cover === 'founder' && !ok('cov', 'founder')) || !pxTierOk(m, 'cov', p.cover) ? '' : p.cover,
    stk: (Array.isArray(p.stk) ? p.stk : []).filter(s => s && (!FDS.stk.includes(s.k) || ok('stk', s.k)) && pxTierOk(m, 'stk', s.k))
  };
};

/* #закрытые вещи: без имён, картинок и намёков */
const unlocked38 = unlocked;
unlocked = function (kind, k) {
  if (FDS[kind] && FDS[kind].includes(k)) return isFounder();
  return isFounder() || unlocked38(kind, k);
};
/* ниже дополнена 5 раз, все места: node tools/where.js lockHint */
function lockHint() {
  return tr('It’s a secret. Explore and find it yourself!');
}
const secTile = (cls, attr, k) =>
  `<button class="rwd sec lk${cls}" data-${attr}="${k}" title="${esc(tr('Secret'))}" aria-label="${esc(tr('Secret'))}"><span class="secq">?</span><small>???</small></button>`;
const tileCov38 = tileCov,
  tileFr38 = tileFr,
  tileStk38 = tileStk;
tileCov = k => (unlocked('cov', k) ? tileCov38(k) : FDS.cov.includes(k) ? '' : secTile(' cov', 'cov', k));
tileFr = k => (unlocked('frm', k) ? tileFr38(k) : FDS.frm.includes(k) ? '' : secTile('', 'frm', k));
tileStk = k => (unlocked('stk', k) ? tileStk38(k) : FDS.stk.includes(k) ? '' : secTile(' stk', 'stk', k));

/* #живой фон основателя (Свой фон → Основатель) */
const cbDraw38 = cbDraw;
cbDraw = function (x, W, H, t, s, st) {
  if (s.k !== 'founder') return cbDraw38(x, W, H, t, s, st);
  const sp = s.sp / 5,
    dn = s.dn,
    m = Math.min(W, H),
    R = k => {
      const v = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    cx = W / 2,
    cy = H * 0.42;
  let g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.8);
  g.addColorStop(0, '#3a0f70');
  g.addColorStop(0.45, '#180636');
  g.addColorStop(1, '#05010c');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'lighter';
  const L = Math.max(W, H);
  for (let i = 0; i < 14; i++) {
    const a = t * 0.05 * sp + (i * Math.PI) / 7,
      w = 0.07 + 0.03 * Math.sin(t * 0.7 + i);
    g = x.createRadialGradient(cx, cy, 0, cx, cy, L);
    g.addColorStop(0, i % 2 ? 'rgba(255,190,60,.20)' : 'rgba(255,79,216,.16)');
    g.addColorStop(1, 'rgba(255,190,60,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(cx + Math.cos(a - w) * L, cy + Math.sin(a - w) * L);
    x.lineTo(cx + Math.cos(a + w) * L, cy + Math.sin(a + w) * L);
    x.closePath();
    x.fill();
  }
  for (let l = 0; l < 3; l++) {
    x.beginPath();
    for (let i = 0; i <= W; i += Math.max(2, W / 120)) {
      const y = H * (0.74 + l * 0.07) + Math.sin((i / W) * (5 + l) + t * 0.5 * sp + l * 2) * H * 0.045;
      i ? x.lineTo(i, y) : x.moveTo(i, y);
    }
    x.strokeStyle = ['rgba(255,200,61,.75)', 'rgba(255,79,216,.55)', 'rgba(79,227,255,.45)'][l];
    x.lineWidth = Math.max(1.5, m / 220);
    x.stroke();
  }
  for (let i = 0; i < dn * 14; i++) {
    const px = R(i + 1) * W + Math.sin(t * 0.6 * sp + i) * m * 0.03,
      py = H - ((t * 16 * sp * (0.3 + R(i + 2)) * (H / 450) + R(i + 3) * H) % H),
      r = Math.max(0.8, (m / 420) * (0.6 + R(i + 4) * 1.8));
    x.fillStyle = `rgba(255,${190 + Math.round(R(i + 5) * 50)},90,${0.25 + 0.6 * Math.abs(Math.sin(t * (1 + R(i)) + i))})`;
    x.beginPath();
    x.arc(px, py, r, 0, 7);
    x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  const k = m * 0.0058 * (1 + 0.02 * Math.sin(t * 1.4)),
    P = [
      [-21, 12],
      [-24, -11],
      [-12, -2],
      [0, -20],
      [12, -2],
      [24, -11],
      [21, 12]
    ];
  x.save();
  x.translate(cx, cy + Math.sin(t * 0.8) * m * 0.012);
  x.scale(k, k);
  x.beginPath();
  P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath();
  x.lineJoin = 'round';
  x.fillStyle = 'rgba(20,5,45,.55)';
  x.fill();
  for (const [w, c] of [
    [7, 'rgba(255,79,216,.18)'],
    [4, 'rgba(255,179,0,.3)'],
    [1.6, '#ffe08a']
  ]) {
    x.lineWidth = w;
    x.strokeStyle = c;
    x.stroke();
    x.beginPath();
    P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
  }
  x.fillStyle = '#4fe3ff';
  x.beginPath();
  x.moveTo(0, -7);
  x.lineTo(5, 0);
  x.lineTo(0, 7);
  x.lineTo(-5, 0);
  x.closePath();
  x.fill();
  x.restore();
};
const cbPublish38 = cbPublish;
cbPublish = async function () {
  if (cbEd && cbEd.k === 'founder') {
    toast(tr('This background is only yours'));
    return;
  }
  return cbPublish38();
};
let fdOn = null;
function fdSync() {
  const on = isFounder();
  if (on === fdOn) return;
  fdOn = on;
  if (on) CBK.founder = 'Founder';
  else delete CBK.founder;
  try {
    const o = JSON.parse(localStorage.getItem('voxelify-cbg') || 'null');
    if (o) CB = cbClean(o);
  } catch (e) {}
  if (cfg.bgtpl === 'custom') bgRender();
  mebUpd();
  if (!$('prof').hidden) profDraw();
}
const accUse38 = accUse;
accUse = function (id) {
  accUse38(id);
  fdSync();
};
const accOut38 = accOut;
accOut = function () {
  accOut38();
  fdSync();
};
const meLoad38 = meLoad;
meLoad = async function () {
  await meLoad38();
  fdSync();
};
fdSync();

/* #книга-гид */
const GD = {
  en: [
    [
      'plus',
      'Adding music',
      [
        'Tap “Add files” at the top, or the folder icon to add a whole folder. On a computer you can also drag files into the window.',
        'Your files stay on your device: they are not uploaded anywhere. If you clear the site data in the browser, the library goes too, so keep the originals or make a backup (Settings → System settings → Data and memory).'
      ]
    ],
    [
      'play',
      'Playing',
      [
        'Tap a track to play it. Tap the player at the bottom to open it full screen: the cover, lyrics, queue, speed and sleep timer are there.',
        'The ⋯ button on a track (or a right click) opens everything you can do with it: play next, add to an album, edit the tags, cut a ringtone.'
      ]
    ],
    [
      'globe',
      'Finding music online',
      [
        'The search field looks through your library and online at the same time. The globe icon opens a separate online search.',
        'Online music comes from Audius, Openverse and the Internet Archive: independent artists and free music. Big-label songs are not there. The “For you” tab has recommendations and radio.'
      ]
    ],
    [
      'disc',
      'Albums and playlists',
      [
        'The disc icon at the top opens albums. Create your own, put a photo on it and add tracks. Smart playlists fill themselves.',
        '“Import a list” finds tracks from a text list or a CSV file.'
      ]
    ],
    [
      'sliders',
      'Sound',
      [
        'The Sound window has the equalizer, volume boost and the effects Slowed + reverb, Nightcore and 8D, with sliders for reverb, pitch and bass and your own presets.',
        '“Soundpad and virtual microphone” plays sounds and music into calls. For Discord and games, install a virtual cable and choose it there.'
      ]
    ],
    [
      'palette',
      'Look',
      [
        'Settings → Background: animated backgrounds, their brightness and speed. The + tile adds your own pictures, GIFs and videos (up to 100 MB each, only on this device): they can be renamed, replaced and deleted with ×. A built-in background can be removed with × too, and System → Data and memory brings the removed ones back. Drag the tiles to put them in your own order (on a phone, hold a tile first). “App theme” turns the app into Sakurify, Snowify, Newyearify and others: the name, the color and the icon change, and each theme shows its own backgrounds. Your own background keeps the theme you chose for it and gets a light movement on top. “Look of this track”: with “Own look” everything you change is kept only for the song that is playing and turns on together with it; “Same as everywhere” removes it. Profile → Customization: your profile, colors, the neon glow, fonts and covers. With Premium you can upload your own avatar frame: a picture with a transparent middle fits best, and a ring is cut out of any other picture. Press the frame again to choose another picture. “Your own background” lets you build one and share it in the gallery.'
      ]
    ],
    [
      'user',
      'Profile',
      [
        'Tap the round avatar at the top. You can create a profile on this device or sign in with Google or e-mail, and then it works on all your devices.',
        'The ⋯ button → Edit changes the name, photo, cover, frame, stickers and name style. The @username can be changed once a week.'
      ]
    ],
    [
      'users',
      'Friends, chats and calls',
      [
        'Find people by @username and tap “Add friend”. With friends you can write, send photos, stickers, voice messages and files up to 5 MB, and call.',
        'Type @ in a chat to mention someone: Tab or Enter picks a person. @time shows a time in each reader’s own time zone, @track adds the song you are playing. Emoji, stickers and GIFs have their own buttons (on a phone, tabs inside the emoji window). “My stickers” takes any picture or GIF of yours; they stay on this device. If an empty field suggests a text in grey, Tab types it in.',
        'Friends see when you are online or when you were last here. To hide it, choose “Invisible” in the profile. Music you send goes straight from your device: the first time you both need to be online, after that the friend can play it any time.',
        '“Listen together” in the profile makes a room: send the link and everyone hears the same music at the same moment. In a room there are a DJ panel, a vote for the next track and a shared playlist.',
        'When there is a call in a group, a panel above the chat shows who is talking: “Join with video”, “Join by voice” or “Watch the stream”. The list on the right shows what each person is doing. Point at a message for quick reactions.',
        'In a voice channel the ✦ button → “Draw together” opens a picture editor for everyone in the channel: layers, brushes, selection, retouching, colors, filters and text. Photos can be added with Ctrl+V, by dragging or with File → Add photos; the picture is saved as PNG, JPG, WebP or PSD. The picture lives while the activity is on, so save it before you finish.',
        'Every keyboard shortcut can be changed in Settings → Controls: press a row, then the new key or a combination such as Ctrl + Shift + M. If the key is taken, the two actions swap keys. In a call X mutes the microphone, C the headphones, Z is for earplugs. They work while the Voxelify window is open.'
      ]
    ],
    [
      'upload',
      'Publish your music',
      [
        'Profile → My tracks: publish your own music by link (Audius, Internet Archive or a direct https file). Others can like it and follow you.'
      ]
    ],
    [
      'devices',
      'My devices',
      [
        'Settings → System settings → My devices shows what plays on your phone and computer. Online tracks continue on another device from the same second. Your own files continue only if the other device has them too.'
      ]
    ],
    [
      'spark',
      'Badges and secrets',
      [
        'Badges are goals: they show what to do. Covers, frames and stickers marked “?” are secrets. Nobody will tell you where they are: explore the app.'
      ]
    ],
    [
      'lock',
      'Privacy',
      [
        'Your library is stored in your browser. Your public profile, published tracks, likes and follows can be seen by everyone. Chats are visible to you and your friend; they are kept in the cloud database and are not end-to-end encrypted.'
      ]
    ],
    [
      'gear',
      'If something is wrong',
      [
        'The page is old: press Ctrl+F5; on a phone, close the app completely and open it twice.',
        'A file does not play: the format is not supported, convert it to mp3 or mp4.',
        'No internet: your own music still plays, cloud features wait.',
        'A call or a room does not connect: try another network, some block direct connections.'
      ]
    ]
  ],
  ru: [
    [
      'plus',
      'Как добавить музыку',
      [
        'Нажмите «Добавить файлы» вверху или значок папки, чтобы добавить папку целиком. На компьютере файлы можно просто перетащить в окно.',
        'Файлы остаются на вашем устройстве и никуда не загружаются. Если очистить данные сайта в браузере, медиатека тоже пропадёт, поэтому храните оригиналы или делайте копию (Настройки → Система → Данные и память).'
      ]
    ],
    [
      'play',
      'Как слушать',
      [
        'Нажмите на трек, и он заиграет. Нажмите на плеер внизу, чтобы открыть его на весь экран: там обложка, текст, очередь, скорость и таймер сна.',
        'Кнопка ⋯ у трека (или правый клик) открывает все действия: играть следом, добавить в альбом, изменить теги, нарезать рингтон.'
      ]
    ],
    [
      'globe',
      'Музыка из интернета',
      [
        'Строка поиска ищет сразу и в вашей медиатеке, и в интернете. Значок глобуса открывает отдельный онлайн-поиск.',
        'Онлайн-музыка берётся из Audius, Openverse и Internet Archive: это независимые артисты и свободная музыка. Песен крупных лейблов там нет. Во вкладке «Для вас» — рекомендации и радио.'
      ]
    ],
    [
      'disc',
      'Альбомы и плейлисты',
      [
        'Значок диска вверху открывает альбомы. Создайте свой, поставьте фото и добавьте треки. Умные плейлисты собираются сами.',
        '«Импорт списка» ищет треки из текста или файла CSV.'
      ]
    ],
    [
      'sliders',
      'Звук',
      [
        'В окне «Звук» — эквалайзер, усиление громкости, эффекты Slowed + reverb, Nightcore и 8D, ползунки реверберации, высоты тона и баса и свои пресеты.',
        '«Саундпад и виртуальный микрофон» проигрывает звуки и музыку в звонки. Для Discord и игр установите виртуальный кабель и выберите его там.'
      ]
    ],
    [
      'palette',
      'Внешний вид',
      [
        'Настройки → Фон: анимированные фоны, их яркость и скорость. Плитка с плюсом добавляет ваши картинки, GIF и видео (до 100 МБ каждый, только на этом устройстве): их можно переименовать, заменить и удалить крестиком. Встроенный фон тоже убирается крестиком, а вернуть убранные можно в Система → Данные и память. Плитки можно перетаскивать и ставить в своём порядке (на телефоне сначала подержите плитку). «Тема приложения» превращает его в Sakurify, Snowify, Newyearify и другие: меняются название, цвет и значок, и у каждой темы свои фоны. Ваш собственный фон запоминает выбранную для него тему, и поверх картинки появляется лёгкое движение. «Вид этой песни»: со «Своим видом» всё, что вы меняете, запоминается только для играющей песни и включается вместе с ней; «Как везде» убирает этот вид. Профиль → Кастомизация: ваш профиль, цвета, неоновое свечение, шрифты и обложки. С Premium можно загрузить свою рамку аватара: лучше всего подходит картинка с прозрачной серединой, из любой другой вырежется кольцо. Нажмите на рамку ещё раз, чтобы выбрать другую картинку. В «Свой фон» можно собрать собственный и поделиться им в галерее.'
      ]
    ],
    [
      'user',
      'Профиль',
      [
        'Нажмите на круглый аватар вверху. Профиль можно создать на этом устройстве или войти через Google либо почту — тогда он будет на всех ваших устройствах.',
        'Кнопка ⋯ → «Редактировать» меняет имя, фото, обложку, рамку, стикеры и стиль имени. @юзернейм можно менять раз в неделю.'
      ]
    ],
    [
      'users',
      'Друзья, чаты и звонки',
      [
        'Найдите человека по @юзернейму и нажмите «Добавить в друзья». Друзьям можно писать, отправлять фото, стикеры, голосовые и файлы до 5 МБ и звонить.',
        'Наберите @ в чате, чтобы позвать человека: Tab или Enter вставляет выбранного. @time показывает время в часовом поясе того, кто читает, @track добавляет песню, которая у вас играет. У эмодзи, стикеров и GIF свои кнопки (на телефоне — вкладки в окошке эмодзи). В «Мои стикеры» можно добавить любую свою картинку или GIF, они хранятся на этом устройстве. Если пустое поле серым предлагает текст, Tab его введёт.',
        'Друзья видят, в сети вы или когда были. Чтобы это скрыть, выберите в профиле «Невидимка». Музыка идёт прямо с вашего устройства: в первый раз вы оба должны быть в сети, потом друг может включать её когда угодно.',
        '«Слушать вместе» в профиле создаёт комнату: отправьте ссылку, и все услышат одну музыку в один момент. В комнате есть диджей-панель, голосование за следующий трек и общий плейлист.',
        'Когда в группе идёт звонок, панель над чатом показывает, кто говорит: «Войти с видео», «Войти голосом» или «Смотреть стрим». В списке справа видно, чем занят каждый. Наведите мышь на сообщение, и появятся быстрые реакции.',
        'В голосовом канале кнопка ✦ → «Рисовать вместе» открывает редактор картинок сразу для всех в канале: слои, кисти, выделение, ретушь, цвет, фильтры и текст. Фото вставляется через Ctrl+V, перетаскиванием или в меню «Файл»; сохранить можно в PNG, JPG, WebP или PSD. Рисунок живёт, пока идёт занятие, поэтому сохраните его до конца.',
        'Любую горячую клавишу можно поменять в Настройках → Управление: нажмите на строку, затем на новую клавишу или сочетание, например Ctrl + Shift + M. Если клавиша занята, действия поменяются клавишами. В звонке X выключает микрофон, C — наушники, Z — беруши. Работают, когда открыто окно Voxelify.'
      ]
    ],
    [
      'upload',
      'Публикация своей музыки',
      [
        'Профиль → Мои треки: публикуйте свою музыку по ссылке (Audius, Internet Archive или прямой https-файл). Другие смогут ставить лайки и подписываться.'
      ]
    ],
    [
      'devices',
      'Мои устройства',
      [
        'Настройки → Система → Мои устройства показывает, что играет на телефоне и компьютере. Онлайн-треки продолжаются на другом устройстве с той же секунды. Свои файлы — только если они есть и там.'
      ]
    ],
    [
      'spark',
      'Значки и секреты',
      [
        'Значки — это цели: на них написано, что сделать. Обложки, рамки и стикеры со знаком «?» — секреты. Где они, никто не подскажет: исследуйте приложение.'
      ]
    ],
    [
      'lock',
      'Приватность',
      [
        'Медиатека хранится в вашем браузере. Публичный профиль, опубликованные треки, лайки и подписки видят все. Чаты видите вы и ваш друг; они лежат в облачной базе без сквозного шифрования.'
      ]
    ],
    [
      'gear',
      'Если что-то не так',
      [
        'Страница старая: нажмите Ctrl+F5; на телефоне полностью закройте приложение и откройте дважды.',
        'Файл не играет: формат не поддерживается, переведите его в mp3 или mp4.',
        'Нет интернета: своя музыка играет, облачные функции подождут.',
        'Не соединяется звонок или комната: попробуйте другую сеть, некоторые блокируют прямые соединения.'
      ]
    ]
  ]
};
const GDX = {
  'fr': [
    [
      'Ajouter de la musique',
      'Touchez « Ajouter des fichiers » ou l’icône de dossier, ou glissez des fichiers dans la fenêtre. Les fichiers restent sur votre appareil : gardez les originaux ou faites une sauvegarde.'
    ],
    [
      'Écouter',
      'Touchez un titre pour le lire et le lecteur en bas pour l’agrandir. Le bouton ⋯ (ou un clic droit) ouvre toutes les actions.'
    ],
    [
      'Musique en ligne',
      'La recherche parcourt votre bibliothèque et Internet : Audius, Openverse et Internet Archive, donc des indépendants et de la musique libre.'
    ],
    [
      'Albums et playlists',
      'L’icône de disque ouvre les albums. Créez le vôtre ; les playlists intelligentes se remplissent seules.'
    ],
    ['Son', 'La fenêtre Son contient l’égaliseur, l’amplification et les effets Slowed + reverb, Nightcore et 8D.'],
    [
      'Apparence',
      'Réglages → Apparence : thèmes, polices, couleurs et fonds animés. « Votre propre fond » permet d’en créer un et de le partager.'
    ],
    [
      'Profil',
      'Touchez l’avatar rond. Créez un profil local ou connectez-vous par Google ou e-mail. ⋯ → Modifier change tout ; le @nom une fois par semaine.'
    ],
    [
      'Amis, chats et appels',
      'Trouvez quelqu’un par @nom et ajoutez-le. Écrivez, envoyez photos, vocaux et fichiers jusqu’à 5 Mo, appelez. « Écouter ensemble » crée une salle.'
    ],
    ['Publier votre musique', 'Profil → Mes titres : publiez par lien (Audius, Internet Archive ou https direct).'],
    ['Mes appareils', 'Profil → Mes appareils montre ce qui joue ailleurs et permet de reprendre ici.'],
    ['Badges et secrets', 'Les badges sont des objectifs. Les éléments « ? » sont des secrets : explorez.'],
    [
      'Confidentialité',
      'La bibliothèque est dans votre navigateur. Profil public, titres, likes et abonnements sont visibles par tous. Les chats sont dans le cloud, sans chiffrement de bout en bout.'
    ],
    [
      'En cas de problème',
      'Ancienne page : Ctrl+F5 ou rouvrez l’appli deux fois. Fichier illisible : convertissez en mp3 ou mp4. Appel impossible : essayez un autre réseau.'
    ]
  ],
  'es': [
    [
      'Añadir música',
      'Toca «Añadir archivos» o la carpeta, o arrastra archivos a la ventana. Se quedan en tu dispositivo: guarda los originales o haz una copia.'
    ],
    [
      'Reproducir',
      'Toca una pista para oírla y el reproductor de abajo para ampliarlo. El botón ⋯ (o clic derecho) abre todas las acciones.'
    ],
    [
      'Música en línea',
      'La búsqueda mira en tu biblioteca y en Internet: Audius, Openverse e Internet Archive, es decir, independientes y música libre.'
    ],
    ['Álbumes y listas', 'El icono de disco abre los álbumes. Crea el tuyo; las listas inteligentes se llenan solas.'],
    ['Sonido', 'La ventana Sonido tiene ecualizador, amplificación y los efectos Slowed + reverb, Nightcore y 8D.'],
    [
      'Apariencia',
      'Ajustes → Apariencia: temas, fuentes, colores y fondos animados. «Tu propio fondo» permite crear uno y compartirlo.'
    ],
    [
      'Perfil',
      'Toca el avatar redondo. Crea un perfil local o entra con Google o correo. ⋯ → Editar lo cambia todo; el @usuario, una vez por semana.'
    ],
    [
      'Amigos, chats y llamadas',
      'Busca por @usuario y añade amigos. Escribe, envía fotos, audios y archivos de hasta 5 MB, y llama. «Escuchar juntos» crea una sala.'
    ],
    ['Publicar tu música', 'Perfil → Mis pistas: publica con un enlace (Audius, Internet Archive o https directo).'],
    ['Mis dispositivos', 'Perfil → Mis dispositivos muestra qué suena en otros y permite seguir aquí.'],
    ['Insignias y secretos', 'Las insignias son metas. Lo marcado con «?» es secreto: explora.'],
    [
      'Privacidad',
      'La biblioteca está en tu navegador. El perfil público, pistas, me gusta y seguidos los ven todos. Los chats están en la nube, sin cifrado de extremo a extremo.'
    ],
    [
      'Si algo falla',
      'Página antigua: Ctrl+F5 o reabre la app dos veces. Archivo que no suena: conviértelo a mp3 o mp4. Llamada fallida: prueba otra red.'
    ]
  ],
  'nl': [
    [
      'Muziek toevoegen',
      'Tik op ‘Bestanden toevoegen’ of het mapje, of sleep bestanden naar het venster. Ze blijven op je apparaat: bewaar de originelen of maak een back-up.'
    ],
    [
      'Afspelen',
      'Tik op een nummer om het te spelen en op de speler onderaan om die te vergroten. De knop ⋯ (of rechtsklik) toont alle acties.'
    ],
    [
      'Muziek online',
      'Zoeken kijkt in je bibliotheek en online: Audius, Openverse en Internet Archive, dus onafhankelijke en vrije muziek.'
    ],
    ['Albums en playlists', 'Het schijfje opent albums. Maak er zelf een; slimme playlists vullen zichzelf.'],
    ['Geluid', 'Het venster Geluid heeft de equalizer, versterking en de effecten Slowed + reverb, Nightcore en 8D.'],
    [
      'Uiterlijk',
      'Instellingen → Uiterlijk: thema’s, lettertypen, kleuren en bewegende achtergronden. Met ‘Je eigen achtergrond’ maak en deel je er een.'
    ],
    [
      'Profiel',
      'Tik op de ronde avatar. Maak een lokaal profiel of log in met Google of e-mail. ⋯ → Bewerken past alles aan; de @naam één keer per week.'
    ],
    [
      'Vrienden, chats en bellen',
      'Zoek op @naam en voeg vrienden toe. Schrijf, stuur foto’s, spraak en bestanden tot 5 MB, en bel. ‘Samen luisteren’ maakt een kamer.'
    ],
    ['Je muziek publiceren', 'Profiel → Mijn nummers: publiceer via een link (Audius, Internet Archive of directe https).'],
    ['Mijn apparaten', 'Profiel → Mijn apparaten toont wat elders speelt en laat je hier verdergaan.'],
    ['Badges en geheimen', 'Badges zijn doelen. Alles met ‘?’ is geheim: ga op zoek.'],
    [
      'Privacy',
      'Je bibliotheek staat in je browser. Openbaar profiel, nummers, likes en gevolgden ziet iedereen. Chats staan in de cloud, zonder end-to-end-versleuteling.'
    ],
    [
      'Als iets niet werkt',
      'Oude pagina: Ctrl+F5 of open de app twee keer. Bestand speelt niet: zet om naar mp3 of mp4. Bellen lukt niet: probeer een ander netwerk.'
    ]
  ],
  'zh': [
    ['添加音乐', '点“添加文件”或文件夹图标，或把文件拖进窗口。文件只留在你的设备上，请保留原件或做备份。'],
    ['播放', '点曲目即可播放，点底部播放器可全屏。⋯ 按钮（或右键）打开所有操作。'],
    ['在线音乐', '搜索会同时查找媒体库和网络：Audius、Openverse、Internet Archive，即独立音乐和自由音乐。'],
    ['专辑和歌单', '唱片图标打开专辑，可自己创建；智能歌单会自动填充。'],
    ['声音', '“声音”窗口有均衡器、音量增强以及 Slowed + reverb、Nightcore、8D 效果。'],
    ['外观', '设置 → 外观：主题、字体、颜色和动态背景。“自定义背景”可制作并分享背景。'],
    ['个人资料', '点圆形头像。可创建本机资料，或用 Google/邮箱登录。⋯ → 编辑可修改一切；@用户名每周可改一次。'],
    ['好友、聊天和通话', '用 @用户名找人并加好友。可发文字、照片、语音和最大 5 MB 的文件，也可通话。“一起听”可创建房间。'],
    ['发布你的音乐', '个人资料 → 我的曲目：用链接发布（Audius、Internet Archive 或 https 直链）。'],
    ['我的设备', '个人资料 → 我的设备：查看其他设备在播什么，并在这里继续。'],
    ['徽章和秘密', '徽章是目标。带“?”的是秘密，自己去探索吧。'],
    ['隐私', '媒体库保存在浏览器里。公开资料、曲目、点赞和关注所有人可见。聊天存于云端，没有端到端加密。'],
    ['遇到问题', '页面是旧的：按 Ctrl+F5 或重新打开应用两次。文件无法播放：转成 mp3 或 mp4。通话失败：换个网络。']
  ],
  'ja': [
    [
      '音楽を追加',
      '「ファイルを追加」かフォルダのアイコンを押すか、ウィンドウにドラッグします。ファイルは端末内だけに保存されます。元のファイルかバックアップを残してください。'
    ],
    ['再生', '曲を押すと再生、下のプレーヤーを押すと全画面です。⋯（または右クリック）で全操作が開きます。'],
    [
      'オンラインの音楽',
      '検索はライブラリとネットを同時に探します。Audius、Openverse、Internet Archive の独立系とフリー音楽です。'
    ],
    ['アルバムとプレイリスト', 'ディスクのアイコンでアルバムを開き、自分で作れます。スマートプレイリストは自動です。'],
    ['サウンド', 'イコライザー、音量ブースト、Slowed + reverb、Nightcore、8D があります。'],
    ['外観', '設定 → 外観でテーマ、フォント、色、動く背景を変更。「自分の背景」で作成と共有ができます。'],
    ['プロフィール', '丸いアバターを押します。端末内に作るか Google・メールでログイン。⋯ → 編集で変更、@ユーザー名は週1回です。'],
    [
      '友達・チャット・通話',
      '@ユーザー名で探して友達に追加。メッセージ、写真、音声、5 MB までのファイル、通話が使えます。「一緒に聴く」で部屋を作れます。'
    ],
    ['自分の音楽を公開', 'プロフィール → マイトラック：リンク（Audius、Internet Archive、https 直リンク）で公開します。'],
    ['マイデバイス', 'プロフィール → マイデバイスで他の端末の再生を確認し、ここで続けられます。'],
    ['バッジと秘密', 'バッジは目標です。「?」は秘密なので探してみてください。'],
    [
      'プライバシー',
      'ライブラリはブラウザ内です。公開プロフィール、曲、いいね、フォローは誰でも見られます。チャットはクラウド保存で、エンドツーエンド暗号化はありません。'
    ],
    ['困ったとき', '古いページ：Ctrl+F5 かアプリを2回開き直す。再生できない：mp3 か mp4 に変換。通話できない：別の回線を試す。']
  ],
  'ko': [
    [
      '음악 추가',
      '‘파일 추가’나 폴더 아이콘을 누르거나 창에 끌어다 놓으세요. 파일은 기기에만 남으니 원본이나 백업을 보관하세요.'
    ],
    ['재생', '트랙을 누르면 재생되고 아래 플레이어를 누르면 전체 화면이 돼요. ⋯ 버튼(또는 우클릭)에 모든 기능이 있어요.'],
    ['온라인 음악', '검색은 보관함과 인터넷(Audius, Openverse, Internet Archive)을 함께 찾아요. 인디와 자유 음악이에요.'],
    ['앨범과 플레이리스트', '디스크 아이콘으로 앨범을 열고 직접 만드세요. 스마트 플레이리스트는 자동이에요.'],
    ['소리', '이퀄라이저, 볼륨 증폭, Slowed + reverb, Nightcore, 8D 효과가 있어요.'],
    ['모양', '설정 → 모양: 테마, 글꼴, 색, 움직이는 배경. ‘나만의 배경’에서 만들고 공유할 수 있어요.'],
    [
      '프로필',
      '둥근 아바타를 누르세요. 기기 프로필을 만들거나 Google·이메일로 로그인하세요. ⋯ → 편집에서 바꾸고, @이름은 주 1회 변경돼요.'
    ],
    [
      '친구, 채팅, 통화',
      '@이름으로 찾아 친구를 추가하세요. 글, 사진, 음성, 5 MB 이하 파일, 통화를 쓸 수 있어요. ‘함께 듣기’로 방을 만드세요.'
    ],
    ['내 음악 올리기', '프로필 → 내 트랙: 링크(Audius, Internet Archive, https 직접 링크)로 올리세요.'],
    ['내 기기', '프로필 → 내 기기에서 다른 기기의 재생을 보고 여기서 이어 들으세요.'],
    ['배지와 비밀', '배지는 목표예요. ‘?’는 비밀이니 직접 찾아보세요.'],
    [
      '개인정보',
      '보관함은 브라우저에 있어요. 공개 프로필, 트랙, 좋아요, 팔로우는 모두에게 보여요. 채팅은 클라우드에 있고 종단간 암호화는 없어요.'
    ],
    [
      '문제가 있을 때',
      '옛 페이지: Ctrl+F5 또는 앱을 두 번 다시 열기. 재생 안 됨: mp3나 mp4로 변환. 통화 실패: 다른 네트워크 시도.'
    ]
  ],
  'hy': [
    [
      'Ավելացնել երաժշտություն',
      'Սեղմեք «Ավելացնել ֆայլեր» կամ թղթապանակի նշանը, կամ ֆայլերը քաշեք պատուհան։ Դրանք մնում են ձեր սարքում, ուստի պահեք բնօրինակները կամ պահուստ արեք։'
    ],
    [
      'Լսել',
      'Սեղմեք երգին՝ միացնելու, իսկ ներքևի նվագարկիչին՝ մեծացնելու համար։ ⋯ կոճակը (կամ աջ սեղմումը) բացում է բոլոր գործողությունները։'
    ],
    [
      'Առցանց երաժշտություն',
      'Որոնումը նայում է գրադարանում և համացանցում՝ Audius, Openverse, Internet Archive. անկախ և ազատ երաժշտություն։'
    ],
    ['Ալբոմներ և ցանկեր', 'Սկավառակի նշանը բացում է ալբոմները։ Ստեղծեք ձերը. խելացի ցանկերը լրացվում են ինքնուրույն։'],
    ['Ձայն', '«Ձայն» պատուհանում են էկվալայզերը, ուժեղացումը և Slowed + reverb, Nightcore, 8D էֆեկտները։'],
    ['Տեսք', 'Կարգավորումներ → Տեսք՝ թեմաներ, տառատեսակներ, գույներ, շարժվող ֆոներ։ «Ձեր ֆոնը» թույլ է տալիս ստեղծել և կիսվել։'],
    [
      'Պրոֆիլ',
      'Սեղմեք կլոր ավատարին։ Ստեղծեք պրոֆիլ սարքում կամ մտեք Google-ով կամ փոստով։ ⋯ → Խմբագրել. @օգտանունը փոխվում է շաբաթը մեկ։'
    ],
    [
      'Ընկերներ, զրույցներ, զանգեր',
      'Գտեք @օգտանունով և ավելացրեք։ Գրեք, ուղարկեք լուսանկար, ձայն և մինչև 5 ՄԲ ֆայլ, զանգեք։ «Լսել միասին»-ը սենյակ է ստեղծում։'
    ],
    ['Հրապարակել երաժշտություն', 'Պրոֆիլ → Իմ երգերը՝ հրապարակեք հղումով (Audius, Internet Archive կամ ուղիղ https)։'],
    ['Իմ սարքերը', 'Պրոֆիլ → Իմ սարքերը ցույց է տալիս, թե ինչ է հնչում այլ սարքում, և շարունակում այստեղ։'],
    ['Նշաններ և գաղտնիքներ', 'Նշանները նպատակներ են։ «?»-ով նշվածը գաղտնիք է. փնտրեք։'],
    [
      'Գաղտնիություն',
      'Գրադարանը ձեր դիտարկիչում է։ Հանրային պրոֆիլը, երգերը, հավանումներն ու հետևումները տեսնում են բոլորը։ Զրույցները ամպում են՝ առանց ծայրից ծայր գաղտնագրման։'
    ],
    [
      'Եթե խնդիր կա',
      'Հին էջ՝ Ctrl+F5 կամ երկու անգամ բացեք հավելվածը։ Ֆայլը չի հնչում՝ փոխարկեք mp3 կամ mp4։ Զանգը չի միանում՝ փորձեք այլ ցանց։'
    ]
  ],
  'ka': [
    [
      'მუსიკის დამატება',
      'დააჭირეთ „ფაილების დამატებას“ ან საქაღალდეს, ან ჩააგდეთ ფაილები ფანჯარაში. ისინი თქვენს მოწყობილობაზე რჩება: შეინახეთ ორიგინალები ან ასლი.'
    ],
    ['მოსმენა', 'დააჭირეთ ტრეკს ჩასართავად, ქვედა პლეერს კი გასადიდებლად. ⋯ ღილაკი (ან მარჯვენა კლიკი) ყველა მოქმედებას ხსნის.'],
    [
      'ონლაინ მუსიკა',
      'ძიება ბიბლიოთეკაშიც და ინტერნეტშიც ეძებს: Audius, Openverse, Internet Archive — დამოუკიდებელი და თავისუფალი მუსიკა.'
    ],
    ['ალბომები და სიები', 'დისკის ხატულა ალბომებს ხსნის. შექმენით თქვენი; ჭკვიანი სიები თავად ივსება.'],
    ['ხმა', 'ფანჯარაში „ხმა“ არის ეკვალაიზერი, გაძლიერება და ეფექტები Slowed + reverb, Nightcore, 8D.'],
    [
      'იერსახე',
      'პარამეტრები → იერსახე: თემები, შრიფტები, ფერები, მოძრავი ფონები. „საკუთარი ფონი“ შექმნისა და გაზიარების საშუალებას იძლევა.'
    ],
    [
      'პროფილი',
      'დააჭირეთ მრგვალ ავატარს. შექმენით პროფილი მოწყობილობაზე ან შედით Google-ით ან ფოსტით. ⋯ → რედაქტირება; @სახელი იცვლება კვირაში ერთხელ.'
    ],
    [
      'მეგობრები, ჩატები, ზარები',
      'იპოვეთ @სახელით და დაამატეთ. წერეთ, გაგზავნეთ ფოტო, ხმა და 5 მბ-მდე ფაილი, დარეკეთ. „ერთად მოსმენა“ ოთახს ქმნის.'
    ],
    ['თქვენი მუსიკის გამოქვეყნება', 'პროფილი → ჩემი ტრეკები: გამოაქვეყნეთ ბმულით (Audius, Internet Archive ან პირდაპირი https).'],
    ['ჩემი მოწყობილობები', 'პროფილი → ჩემი მოწყობილობები აჩვენებს, რა უკრავს სხვაგან, და აქ აგრძელებს.'],
    ['ნიშნები და საიდუმლოები', 'ნიშნები მიზნებია. „?“ საიდუმლოა: ეძებეთ.'],
    [
      'კონფიდენციალურობა',
      'ბიბლიოთეკა თქვენს ბრაუზერშია. საჯარო პროფილს, ტრეკებს, მოწონებებს და გამოწერებს ყველა ხედავს. ჩატები ღრუბელშია, ბოლომდე დაშიფვრის გარეშე.'
    ],
    [
      'თუ პრობლემაა',
      'ძველი გვერდი: Ctrl+F5 ან ორჯერ გახსენით აპი. ფაილი არ უკრავს: გადაიყვანეთ mp3 ან mp4-ში. ზარი არ შედგა: სცადეთ სხვა ქსელი.'
    ]
  ],
  'ar': [
    [
      'إضافة الموسيقى',
      'اضغط «إضافة ملفات» أو رمز المجلد، أو اسحب الملفات إلى النافذة. تبقى الملفات على جهازك، فاحتفظ بالأصل أو بنسخة احتياطية.'
    ],
    ['التشغيل', 'اضغط مقطعًا لتشغيله، والمشغّل في الأسفل لتكبيره. زر ⋯ (أو النقر الأيمن) يفتح كل الإجراءات.'],
    ['الموسيقى على الإنترنت', 'يبحث في مكتبتك وعلى الإنترنت معًا: Audius وOpenverse وInternet Archive، أي موسيقى مستقلة وحرة.'],
    ['الألبومات والقوائم', 'رمز القرص يفتح الألبومات. أنشئ ألبومك؛ القوائم الذكية تمتلئ وحدها.'],
    ['الصوت', 'نافذة الصوت فيها المعادل وتضخيم الصوت وتأثيرات Slowed + reverb وNightcore و8D.'],
    ['المظهر', 'الإعدادات → المظهر: السمات والخطوط والألوان والخلفيات المتحركة. «خلفيتك الخاصة» لإنشاء خلفية ومشاركتها.'],
    [
      'الملف الشخصي',
      'اضغط الصورة الدائرية. أنشئ ملفًا على الجهاز أو سجّل الدخول عبر Google أو البريد. ⋯ ← تعديل؛ يتغير @الاسم مرة في الأسبوع.'
    ],
    [
      'الأصدقاء والدردشة والمكالمات',
      'ابحث بـ @الاسم وأضف أصدقاء. راسلهم وأرسل الصور والصوت وملفات حتى 5 م.ب واتصل. «الاستماع معًا» ينشئ غرفة.'
    ],
    ['نشر موسيقاك', 'الملف الشخصي → مقاطعي: انشر برابط (Audius أو Internet Archive أو https مباشر).'],
    ['أجهزتي', 'الملف الشخصي → أجهزتي يعرض ما يعمل على أجهزتك الأخرى لتكمل هنا.'],
    ['الشارات والأسرار', 'الشارات أهداف. ما عليه «?» سر: استكشف.'],
    [
      'الخصوصية',
      'مكتبتك في متصفحك. الملف العام والمقاطع والإعجابات والمتابعات يراها الجميع. الدردشات في السحابة دون تشفير تام بين الطرفين.'
    ],
    [
      'عند حدوث مشكلة',
      'صفحة قديمة: Ctrl+F5 أو أعد فتح التطبيق مرتين. ملف لا يعمل: حوّله إلى mp3 أو mp4. مكالمة لا تتصل: جرّب شبكة أخرى.'
    ]
  ]
};
for (const l in GDX) GD[l] = GDX[l].map(([h, p], i) => [GD.en[i][0], h, [p]]);
/* открыть книгу-гид */
function gdOpen() {
  const l = GD[cfg.lang] ? cfg.lang : 'en';
  $('gdl').lang = l;
  $('gdl').dir = RTL.includes(l) ? 'rtl' : 'ltr';
  $('gdl').innerHTML = GD[l]
    .map(
      ([i, h, ps], n) =>
        `<details class="gdi"${n ? '' : ' open'}><summary><span class="wnic">${ico(i)}</span><b>${esc(h)}</b></summary>${ps.map(p => `<p>${esc(p)}</p>`).join('')}</details>`
    )
    .join('');
  $('gdl').scrollTop = 0;
  showAnim($('gd'));
}
$('gdx').onclick = () => hideAnim($('gd'));
$('gd').onclick = e => {
  if (e.target === $('gd')) hideAnim($('gd'));
};
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && !$('gd').hidden) {
      e.stopImmediatePropagation();
      hideAnim($('gd'));
    }
  },
  true
);
