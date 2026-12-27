// Система ввода для удалённого управления: двигает мышь и нажимает клавиши через Windows (user32.dll).
// Этот файл ничего не решает сам: разрешение спрашивает и проверяет main.js, раздел «Удалённое управление».
const koffi = require('koffi');
const u32 = koffi.load('user32.dll');

/* ---------- Функции Windows ---------- */
const MOUSE = koffi.struct('VX_MOUSE', { dx: 'int32_t', dy: 'int32_t', data: 'uint32_t', flags: 'uint32_t', time: 'uint32_t', extra: 'uintptr_t' });
const KEYBD = koffi.struct('VX_KEYBD', { vk: 'uint16_t', scan: 'uint16_t', flags: 'uint32_t', time: 'uint32_t', extra: 'uintptr_t' });
const INPUT = koffi.struct('VX_INPUT', { type: 'uint32_t', u: koffi.union({ mi: MOUSE, ki: KEYBD }) });
const SendInput = u32.func('uint32_t __stdcall SendInput(uint32_t n, VX_INPUT *list, int size)');
const SetCursorPos = u32.func('int __stdcall SetCursorPos(int x, int y)');
const VkKeyScanExW = u32.func('int16_t __stdcall VkKeyScanExW(uint16_t ch, intptr_t layout)');
const GetKeyboardLayout = u32.func('intptr_t __stdcall GetKeyboardLayout(uint32_t thread)');
const GetForegroundWindow = u32.func('intptr_t __stdcall GetForegroundWindow()');
const GetWindowThreadProcessId = u32.func('uint32_t __stdcall GetWindowThreadProcessId(intptr_t win, intptr_t pid)');
const GetKeyState = u32.func('int16_t __stdcall GetKeyState(int vk)');
const MapVirtualKeyW = u32.func('uint32_t __stdcall MapVirtualKeyW(uint32_t code, uint32_t kind)');
const SIZE = koffi.sizeof(INPUT);
const mouse = (flags, data) => SendInput(1, [{ type: 0, u: { mi: { dx: 0, dy: 0, data: data >>> 0, flags, time: 0, extra: 0 } } }], SIZE);
const keybd = (vk, scan, flags) => SendInput(1, [{ type: 1, u: { ki: { vk, scan, flags, time: 0, extra: 0 } } }], SIZE);

/* ---------- Клавиши: место на клавиатуре → номер клавиши в Windows. 0x100 — клавиши из «расширенного» ряда ---------- */
const SC = {
  Escape: 1, Digit1: 2, Digit2: 3, Digit3: 4, Digit4: 5, Digit5: 6, Digit6: 7, Digit7: 8, Digit8: 9, Digit9: 10, Digit0: 11, Minus: 12, Equal: 13, Backspace: 14, Tab: 15,
  KeyQ: 16, KeyW: 17, KeyE: 18, KeyR: 19, KeyT: 20, KeyY: 21, KeyU: 22, KeyI: 23, KeyO: 24, KeyP: 25, BracketLeft: 26, BracketRight: 27, Enter: 28, ControlLeft: 29,
  KeyA: 30, KeyS: 31, KeyD: 32, KeyF: 33, KeyG: 34, KeyH: 35, KeyJ: 36, KeyK: 37, KeyL: 38, Semicolon: 39, Quote: 40, Backquote: 41, ShiftLeft: 42, Backslash: 43,
  KeyZ: 44, KeyX: 45, KeyC: 46, KeyV: 47, KeyB: 48, KeyN: 49, KeyM: 50, Comma: 51, Period: 52, Slash: 53, ShiftRight: 54, NumpadMultiply: 55, AltLeft: 56, Space: 57, CapsLock: 58,
  F1: 59, F2: 60, F3: 61, F4: 62, F5: 63, F6: 64, F7: 65, F9: 67, F10: 68, F11: 87, F12: 88, NumLock: 0x145, ScrollLock: 70,
  Numpad7: 71, Numpad8: 72, Numpad9: 73, NumpadSubtract: 74, Numpad4: 75, Numpad5: 76, Numpad6: 77, NumpadAdd: 78, Numpad1: 79, Numpad2: 80, Numpad3: 81, Numpad0: 82, NumpadDecimal: 83,
  IntlBackslash: 86, NumpadEnter: 0x11c, ControlRight: 0x11d, NumpadDivide: 0x135, PrintScreen: 0x137, AltRight: 0x138, Home: 0x147, ArrowUp: 0x148, PageUp: 0x149, ArrowLeft: 0x14b,
  ArrowRight: 0x14d, End: 0x14f, ArrowDown: 0x150, PageDown: 0x151, Insert: 0x152, Delete: 0x153, MetaLeft: 0x15b, MetaRight: 0x15c, ContextMenu: 0x15d
};
const EXT = 1, UP = 2, UNI = 4, SCAN = 8;
const held = new Map(); // что сейчас зажато: код → как отпустить
const btns = new Set(); // зажатые кнопки мыши
const mods = () => ({ ctrl: held.has('ControlLeft') || held.has('ControlRight'), alt: held.has('AltLeft') || held.has('AltRight'), meta: held.has('MetaLeft') || held.has('MetaRight'), shift: held.has('ShiftLeft') || held.has('ShiftRight') });
const scan = (code, up) => { const s = SC[code]; keybd(0, s & 0xff, SCAN | (s & 0x100 ? EXT : 0) | (up ? UP : 0)); };

// Буква печатается такой, какую нажал друг, даже если раскладки разные: есть на клавиатуре — нажимаем клавишу, нет — шлём сам знак.
function keyDown(code, ch) {
  const m = mods(), repeat = held.has(code);
  if (ch && ch !== ' ' && !m.ctrl && !m.alt && !m.meta && !/^Numpad/.test(code)) {
    const units = [...Array(ch.length)].map((_, i) => ch.charCodeAt(i));
    if (units.length === 1) {
      const r = VkKeyScanExW(units[0], GetKeyboardLayout(GetWindowThreadProcessId(GetForegroundWindow(), 0)));
      const caps = (GetKeyState(0x14) & 1) && /\p{L}/u.test(ch);
      if (r !== -1 && !(r & 0x600) && !!(r & 0x100) === m.shift && !caps) { const vk = r & 0xff, sc = MapVirtualKeyW(vk, 0); keybd(vk, sc, 0); held.set(code, () => keybd(vk, sc, UP)); return; }
    }
    for (const u of units) { keybd(0, u, UNI); keybd(0, u, UNI | UP); }
    if (!repeat) held.set(code, () => {});
    return;
  }
  if (!SC[code]) return;
  scan(code, false); held.set(code, () => scan(code, true));
}
function keyUp(code) { const f = held.get(code); if (f) { held.delete(code); f(); } }

/* ---------- Мышь ---------- */
const BD = [2, 8, 0x20], BU = [4, 0x10, 0x40]; // левая, средняя, правая в порядке браузера: 0, 1, 2
const bd = b => [BD[0], BD[2], BD[1]][b], bu = b => [BU[0], BU[2], BU[1]][b];
function btn(b, down) { if (down) { btns.add(b); mouse(bd(b), 0); } else if (btns.delete(b)) mouse(bu(b), 0); }

module.exports = {
  move: (x, y) => SetCursorPos(Math.round(x), Math.round(y)),
  btn, keyDown, keyUp,
  wheel: (x, y) => { if (y) mouse(0x800, Math.round(-y * 1.2)); if (x) mouse(0x1000, Math.round(x * 1.2)); },
  // отпустить всё, что осталось зажатым: иначе у хозяина «залипнет» Ctrl или кнопка мыши
  release: () => { for (const c of [...held.keys()]) keyUp(c); for (const b of [...btns]) btn(b, false); }
};
