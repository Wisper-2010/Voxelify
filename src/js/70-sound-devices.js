/* ─── Через что говорить и через что слушать ─── */
/* ================= #Микрофон и наушники ================= */
/* Две первые строки в ⚙ Настройки → Управление. Выбор хранится в VO.inp и VO.out (файл 28), рядом его название: VO.inpN и VO.outN */
/* браузер умеет играть через выбранное устройство (Chrome, Edge и программа; на телефоне это решает сам телефон) */
const earCan = () => outCan() && 'setSinkId' in HTMLMediaElement.prototype;
/* список устройств: микрофоны или наушники и колонки. Без разрешения на микрофон браузер скрывает названия */
async function devList(mic) {
  const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === (mic ? 'audioinput' : 'audiooutput'));
  return all.filter(d => d.label && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications');
}
/* две строки: что выбрано сейчас. Устройство отключили — снова показывается «По умолчанию», и звук тоже идёт туда */
async function micEarDraw() {
  const B = $('micear');
  if (!B || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  const row = async (mic, k, ic, n) => {
    let L = [];
    try {
      L = await devList(mic);
    } catch (e) {}
    const id = mic ? VO.inp : VO.out,
      d = L.find(x => x.deviceId === id),
      name = d ? d.label : (id && !L.length && (mic ? VO.inpN : VO.outN)) || tr('System default');
    return stRow(k, ic, n, `<em>${esc(name)}</em>`);
  };
  const h = (await row(true, 'dmic', 'mic', 'Microphone')) + (earCan() ? await row(false, 'dear', 'head', 'Headphones') : '');
  B.innerHTML = `<div class="stgr">${h}</div>`;
}
/* меню со списком устройств под нажатой строкой */
async function devMenu(mic, b) {
  const r = b.getBoundingClientRect();
  let L = [];
  try {
    L = await devList(mic);
    if (!L.length) {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach(t => t.stop());
      L = await devList(mic);
      micEarDraw();
    }
  } catch (e) {
    toast(
      tr(
        e && e.name === 'NotFoundError'
          ? 'No microphone found'
          : 'Allow the microphone once: then the browser shows the names of your devices'
      )
    );
    return;
  }
  const cur = L.some(d => d.deviceId === (mic ? VO.inp : VO.out)) ? (mic ? VO.inp : VO.out) : '',
    set = mic ? micSet : earSet,
    ic = mic ? 'mic' : 'head',
    it = (id, n) => ({ ic, l: n + (id === cur ? ' ✓' : ''), f: () => set(id, n) });
  showMenu(r.left + 12, r.bottom, [it('', tr('System default')), ...L.map(d => it(d.deviceId, d.label))]);
}
/* говорить через этот микрофон. Идущий звонок и комната переходят на него сразу */
async function micSet(id, name) {
  VO.inp = id;
  VO.inpN = id ? name : '';
  voSave();
  micEarDraw();
  await voReMic();
  if (RM.micOn) {
    if (RM.mic) RM.mic.getTracks().forEach(t => t.stop());
    RM.mic = null;
    RM.micOn = false;
    await rmMicToggle();
  }
}
/* слушать через это устройство: голоса, звуки приложения и музыка */
function earSet(id, name) {
  VO.out = id;
  VO.outN = id ? name : '';
  voSave();
  micEarDraw();
  const to = el => el && el.setSinkId && el.setSinkId(id).catch(() => {});
  for (const p of ME.peers.values()) [p.au, p.sa].forEach(to);
  for (const p of RM.peers.values()) [p.va, p.sa].forEach(to);
  outSet(id, id ? name : '');
}
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener)
  navigator.mediaDevices.addEventListener('devicechange', () => {
    if (!$('set').hidden) micEarDraw();
  });
