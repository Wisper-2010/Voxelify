// Надпись и кнопка «Остановить» на полоске удалённого управления.
const q = new URLSearchParams(location.search), ru = /^ru/.test(q.get('l') || '');
document.getElementById('t').textContent = (ru ? 'Вами управляет ' : 'In control: ') + (q.get('n') || '?');
const b = document.getElementById('s');
b.textContent = (ru ? 'Остановить' : 'Stop') + (q.get('k') ? ' · ' + q.get('k') : '');
b.onclick = () => window.vxCtl.stop();
