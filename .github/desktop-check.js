// Проверка собранной программы: запускает её и ждёт, пока в окне откроется Voxelify.
// Вызывается из desktop.yml на Windows, Mac и Linux; рабочая папка — desktop.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const PORT = 9333, dist = path.resolve('dist');
const exe = {
  win32: [path.join(dist, 'win-unpacked', 'Voxelify.exe')],
  darwin: ['mac', 'mac-arm64'].map(d => path.join(dist, d, 'Voxelify.app', 'Contents', 'MacOS', 'Voxelify')),
  linux: [path.join(dist, 'linux-unpacked', 'voxelify')]
}[process.platform].filter(f => fs.existsSync(f))[0];
if (!exe) { console.error('no program in ' + dist, fs.readdirSync(dist)); process.exit(1); }

const args = ['--remote-debugging-port=' + PORT, '--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'vx-'))];
// на сервере сборки Linux нет экрана и закрыта песочница Chromium
const p = process.platform === 'linux' ? spawn('xvfb-run', ['-a', exe, '--no-sandbox', ...args], { stdio: 'inherit' }) : spawn(exe, args, { stdio: 'inherit' });
let gone = false;
p.on('exit', c => { gone = true; console.log('program ended, code', c); });
p.on('error', e => { gone = true; console.error(e); });

(async () => {
  let ok = false, pg = null;
  for (let i = 0; i < 60 && !ok && !gone; i++) {
    await new Promise(r => setTimeout(r, 1000));
    try {
      const l = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json();
      pg = l.find(x => x.type === 'page' && /github\.io\/Voxelify/.test(x.url) && /Voxelify/.test(x.title));
      ok = !!pg;
      if (ok) console.log('the window is open:', l.map(x => x.title + ' ' + x.url).join(' | '));
    } catch (e) {}
  }
  if (ok) { await new Promise(r => setTimeout(r, 4000)); ok = !gone; } // и не падает сразу после открытия
  // выполнить строку в окне программы и вернуть ответ текстом
  const say = expression => new Promise(done => {
    const w = new WebSocket(pg.webSocketDebuggerUrl);
    setTimeout(() => done('timeout'), 20000);
    w.onerror = () => done('no socket');
    w.onopen = () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    w.onmessage = m => { w.close(); const r = JSON.parse(m.data).result; done(String(r && r.result && r.result.value)); };
  });
  // кнопка «Обновить»: собранная сейчас программа новее релиза, поэтому правильный ответ — none
  if (ok) {
    let a = '';
    for (let i = 0; i < 4 && a !== 'none'; i++) { a = await say('vxDesk.check()'); console.log('update check says:', a); }
    ok = a === 'none';
  }
  // «Запускать вместе с компьютером»: включается, остаётся включённым при новом чтении и выключается
  if (ok && process.platform === 'win32') {
    const a = await say('(async()=>[await vxDesk.login(true),await vxDesk.login(),await vxDesk.login(false),await vxDesk.login()].join())()');
    console.log('start with the computer says:', a);
    ok = a === 'true,true,false,false';
  }
  if (!gone) p.kill();
  if (!ok) console.error('the program did not open Voxelify');
  process.exit(ok ? 0 : 1);
})();
